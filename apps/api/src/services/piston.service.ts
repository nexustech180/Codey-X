import type { ExecuteResult, SupportedLanguage } from "@codey-x/shared-types";

const PISTON_API_URL = process.env.PISTON_API_URL ?? "https://emkc.org/api/v2/piston";
const MAX_OUTPUT_CHARS = 20_000;
const REQUEST_TIMEOUT_MS = 15_000;

const PISTON_LANGUAGE: Record<SupportedLanguage, { language: string; filename: string }> = {
  javascript: { language: "javascript", filename: "main.js" },
  typescript: { language: "typescript", filename: "main.ts" },
  python: { language: "python", filename: "main.py" },
  java: { language: "java", filename: "Main.java" },
  c: { language: "c", filename: "main.c" },
  cpp: { language: "c++", filename: "main.cpp" },
  go: { language: "go", filename: "main.go" },
  rust: { language: "rust", filename: "main.rs" },
};

export class ExecutionUnavailableError extends Error {}

interface PistonRuntime {
  language: string;
  version: string;
  aliases: string[];
}

let runtimesCache: { data: PistonRuntime[]; fetchedAt: number } | null = null;
const RUNTIMES_TTL_MS = 10 * 60 * 1000;

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    throw new ExecutionUnavailableError(
      err instanceof Error && err.name === "AbortError"
        ? "Code execution service timed out"
        : "Code execution service is unreachable",
    );
  } finally {
    clearTimeout(timeout);
  }
}

async function getRuntimes(): Promise<PistonRuntime[]> {
  if (runtimesCache && Date.now() - runtimesCache.fetchedAt < RUNTIMES_TTL_MS) {
    return runtimesCache.data;
  }
  const res = await fetchWithTimeout(`${PISTON_API_URL}/runtimes`, { method: "GET" });
  if (!res.ok) {
    throw new ExecutionUnavailableError("Could not fetch available languages from the execution service");
  }
  const data = (await res.json()) as PistonRuntime[];
  runtimesCache = { data, fetchedAt: Date.now() };
  return data;
}

async function resolveVersion(pistonLanguage: string): Promise<string> {
  const runtimes = await getRuntimes();
  const match = runtimes.find((r) => r.language === pistonLanguage);
  if (!match) {
    throw new ExecutionUnavailableError(`No available runtime for language "${pistonLanguage}"`);
  }
  return match.version;
}

function truncate(text: string): string {
  return text.length > MAX_OUTPUT_CHARS ? `${text.slice(0, MAX_OUTPUT_CHARS)}\n…(truncated)` : text;
}

export async function executeCode(
  language: SupportedLanguage,
  code: string,
  stdin?: string,
): Promise<ExecuteResult> {
  const target = PISTON_LANGUAGE[language];
  const version = await resolveVersion(target.language);

  const res = await fetchWithTimeout(`${PISTON_API_URL}/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      language: target.language,
      version,
      files: [{ name: target.filename, content: code }],
      stdin: stdin ?? "",
      run_timeout: 5000,
      compile_timeout: 10000,
    }),
  });

  if (!res.ok) {
    throw new ExecutionUnavailableError("The execution service rejected the request");
  }

  const body = (await res.json()) as {
    run: { stdout: string; stderr: string; code: number | null; signal: string | null };
    compile?: { stdout: string; stderr: string; code: number | null; signal: string | null };
  };

  const compileFailed = body.compile && body.compile.code !== 0;
  const stdout = compileFailed ? body.compile!.stdout : body.run.stdout;
  const stderr = compileFailed ? body.compile!.stderr : body.run.stderr;
  const exitCode = compileFailed ? body.compile!.code : body.run.code;
  const signal = compileFailed ? body.compile!.signal : body.run.signal;

  return {
    stdout: truncate(stdout),
    stderr: truncate(stderr),
    exitCode,
    timedOut: signal === "SIGKILL",
    language,
    ranAt: new Date().toISOString(),
  };
}
