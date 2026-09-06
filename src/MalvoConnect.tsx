import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import type { MalvoConnectOptions, MalvoError } from "./types";
import { buildConnectUrl } from "./url";
import { acceptsWidgetMessage } from "./events";

/**
 * Renders the hosted Malvo Connect widget in a centered iframe modal and
 * bridges its `postMessage` events to your callbacks.
 *
 * Mounting opens the widget; unmounting closes it. The integrator typically
 * keeps it mounted behind a boolean:
 *
 * ```tsx
 * {open && (
 *   <MalvoConnect
 *     connectToken={token}
 *     onSuccess={({ item }) => console.log(item.id)}
 *     onClose={() => setOpen(false)}
 *   />
 * )}
 * ```
 *
 * Webhooks remain the source of truth; `onSuccess` is a best-effort UX hook.
 */
export function MalvoConnect(props: MalvoConnectOptions) {
  const { onSuccess, onFiscalSuccess, onError, onOpen, onClose, onEvent, mode, connectToken, baseUrl } = props;

  // Keep the latest callbacks without re-subscribing the message listener.
  const handlers = useRef({ onSuccess, onFiscalSuccess, onError, onOpen, onClose, onEvent });
  const iframe = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    handlers.current = { onSuccess, onFiscalSuccess, onError, onOpen, onClose, onEvent };
  }, [onSuccess, onFiscalSuccess, onError, onOpen, onClose, onEvent]);

  const src = buildConnectUrl(props);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (!acceptsWidgetMessage(event, iframe.current?.contentWindow, { mode, connectToken, baseUrl }, window.location.origin)) return;
      const data = event.data as { type?: unknown } | null;
      if (!data || typeof data.type !== "string") return;

      handlers.current.onEvent?.(data as { type: string });

      switch (data.type) {
        case "malvo:success":
          if (mode === "fiscal") return;
          handlers.current.onSuccess?.({
            item: (data as { item: MalvoSuccessItem }).item,
          });
          break;
        case "malvo:fiscal-success": {
          if (mode !== "fiscal" || !("connection" in data)) return;
          const connection = data.connection;
          if (!connection || typeof connection !== "object" || !("id" in connection) || typeof connection.id !== "string" || !("status" in connection) || connection.status !== "ACTIVE") return;
          handlers.current.onFiscalSuccess?.({ connection: { id: connection.id, status: "ACTIVE" } });
          break;
        }
        case "malvo:error":
          handlers.current.onError?.(
            ((data as { error?: MalvoError }).error ?? {
              code: "UNKNOWN",
              message: "Erro desconhecido",
            }) as MalvoError,
          );
          break;
        case "malvo:close":
          handlers.current.onClose?.();
          break;
        default:
          break;
      }
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [mode, connectToken, baseUrl]);

  return (
    <div style={OVERLAY_STYLE} role="dialog" aria-modal="true" aria-label={mode === "fiscal" ? "Conexão fiscal" : "Conexão bancária"}>
      {onClose ? <button type="button" onClick={onClose} aria-label="Fechar conexão" style={CLOSE_STYLE}>×</button> : null}
      <iframe
        ref={iframe}
        referrerPolicy="no-referrer"
        title={mode === "fiscal" ? "Malvo Connect Fiscal" : "Malvo Connect"}
        src={src}
        style={FRAME_STYLE}
        onLoad={() => {
          handlers.current.onOpen?.();
          handlers.current.onEvent?.({ type: "OPEN" });
        }}
        allow="clipboard-write; publickey-credentials-get"
      />
    </div>
  );
}

type MalvoSuccessItem = Record<string, unknown> & {
  id: string;
  status?: string;
};

const OVERLAY_STYLE: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 2147483000,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "rgba(15, 23, 42, 0.55)",
  backdropFilter: "blur(2px)",
};

const FRAME_STYLE: CSSProperties = {
  width: "min(420px, 100%)",
  height: "min(720px, 100%)",
  maxHeight: "100dvh",
  border: "none",
  borderRadius: 16,
  boxShadow: "0 24px 60px rgba(2, 6, 23, 0.45)",
  background: "#fff",
};

const CLOSE_STYLE: CSSProperties = {
  position: "absolute",
  top: 8,
  right: 8,
  width: 40,
  height: 40,
  border: 0,
  borderRadius: 20,
  background: "#fff",
  color: "#334155",
  fontSize: 24,
  cursor: "pointer",
};
