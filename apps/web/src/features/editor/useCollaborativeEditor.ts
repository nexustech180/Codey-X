import { useEffect, useState } from "react";
import { editor as monacoEditor } from "monaco-editor";
import * as Y from "yjs";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { MonacoBinding } from "y-monaco";

const COLLAB_SERVER_URL = import.meta.env.VITE_COLLAB_SERVER_URL ?? "ws://localhost:1234";

export type ConnectionStatus = "connecting" | "connected" | "disconnected";

interface Params {
  roomId: string;
  collabToken: string;
  editorInstance: monacoEditor.IStandaloneCodeEditor | null;
}

/**
 * Wires a Monaco editor instance to a per-room Yjs document over Hocuspocus.
 * Provider, doc, and binding are created/torn down together in one effect
 * so there's never a window where two bindings are attached to the same
 * model (which Monaco rejects with a "deltaDecorations" error).
 */
export function useCollaborativeEditor({ roomId, collabToken, editorInstance }: Params) {
  const [status, setStatus] = useState<ConnectionStatus>("connecting");

  useEffect(() => {
    if (!editorInstance) return;
    const model = editorInstance.getModel();
    if (!model) return;

    const doc = new Y.Doc();
    const provider = new HocuspocusProvider({
      url: COLLAB_SERVER_URL,
      name: `room:${roomId}`,
      token: collabToken,
      document: doc,
      onStatus: ({ status: nextStatus }) => setStatus(nextStatus as ConnectionStatus),
    });
    const yText = doc.getText("monaco");
    const binding = new MonacoBinding(yText, model, new Set([editorInstance]), provider.awareness);

    return () => {
      binding.destroy();
      provider.destroy();
      doc.destroy();
    };
  }, [roomId, collabToken, editorInstance]);

  return { status };
}
