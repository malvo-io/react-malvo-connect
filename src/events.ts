import type { MalvoConnectOptions } from "./types";
import { widgetOrigin } from "./url";

export function fiscalBridge(token: string): { origin: string; nonce: string } | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const claims: unknown = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=")));
    if (!claims || typeof claims !== "object" || !("kind" in claims) || claims.kind !== "fiscal_connect") return null;
    if (!("integratorOrigin" in claims) || typeof claims.integratorOrigin !== "string") return null;
    if (!("bridgeNonce" in claims) || typeof claims.bridgeNonce !== "string" || !claims.bridgeNonce) return null;
    const origin = new URL(claims.integratorOrigin);
    if (origin.origin !== claims.integratorOrigin) return null;
    if (origin.protocol !== "https:" && !(origin.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname))) return null;
    return { origin: origin.origin, nonce: claims.bridgeNonce };
  } catch {
    return null;
  }
}

export function acceptsWidgetMessage(
  event: { source: unknown; origin: string; data: unknown },
  frame: unknown,
  options: Pick<MalvoConnectOptions, "baseUrl" | "connectToken" | "mode">,
  hostOrigin: string,
): boolean {
  if (!frame || event.source !== frame || event.origin !== widgetOrigin(options.baseUrl)) return false;
  if (options.mode !== "fiscal") return true;
  const bridge = fiscalBridge(options.connectToken);
  if (!bridge || bridge.origin !== hostOrigin) return false;
  const data = event.data;
  return Boolean(data && typeof data === "object" && "malvoBridgeNonce" in data && data.malvoBridgeNonce === bridge.nonce);
}
