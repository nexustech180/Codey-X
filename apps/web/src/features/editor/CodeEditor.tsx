import { useEffect, useRef, useState } from "react";
import * as monaco from "monaco-editor";
import type { SupportedLanguage } from "@codey-x/shared-types";
import { useCollaborativeEditor } from "./useCollaborativeEditor";

const MONACO_LANGUAGE: Record<SupportedLanguage, string> = {
  javascript: "javascript",
  typescript: "typescript",
  python: "python",
  java: "java",
  c: "c",
  cpp: "cpp",
  go: "go",
  rust: "rust",
};

interface Props {
  roomId: string;
  collabToken: string;
  language: SupportedLanguage;
  readOnly?: boolean;
  onEditorReady?: (editor: monaco.editor.IStandaloneCodeEditor | null) => void;
}

export default function CodeEditor({ roomId, collabToken, language, readOnly, onEditorReady }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [editorInstance, setEditorInstance] = useState<monaco.editor.IStandaloneCodeEditor | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const instance = monaco.editor.create(containerRef.current, {
      language: MONACO_LANGUAGE[language],
      automaticLayout: true,
      minimap: { enabled: false },
      readOnly: Boolean(readOnly),
      theme: "vs-dark",
    });
    setEditorInstance(instance);
    onEditorReady?.(instance);

    return () => {
      instance.dispose();
      setEditorInstance(null);
      onEditorReady?.(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, readOnly]);

  const { status } = useCollaborativeEditor({ roomId, collabToken, editorInstance });

  return (
    <div>
      <p className="muted" style={{ marginTop: 0 }}>
        sync: {status}
      </p>
      <div ref={containerRef} style={{ height: 480, border: "1px solid rgba(128,128,128,0.3)" }} />
    </div>
  );
}
