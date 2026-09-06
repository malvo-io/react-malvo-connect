import { describe, expect, it } from "vitest";
import { buildConnectUrl } from "../src/url";
import { acceptsWidgetMessage, fiscalBridge } from "../src/events";

function token(payload: Record<string, unknown>) {
  return `header.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.signature`;
}

const claims = { kind: "fiscal_connect", integratorOrigin: "https://customer.example.com", bridgeNonce: "fiscal-nonce" };

describe("fiscal React Connect", () => {
  it("routes explicit fiscal mode to the hosted fiscal widget", () => {
    const url = new URL(buildConnectUrl({ connectToken: "access-token", mode: "fiscal", includeSandbox: true, connectorIds: [10] }));
    expect(url.pathname).toBe("/connect/fiscal");
    expect(url.searchParams.get("token")).toBe("access-token");
    expect(url.searchParams.has("includeSandbox")).toBe(false);
    expect(url.searchParams.has("connectorIds")).toBe(false);
  });

  it("preserves the bank route and filters by default", () => {
    const url = new URL(buildConnectUrl({ connectToken: "bank-token", includeSandbox: true }));
    expect(url.pathname).toBe("/connect");
    expect(url.searchParams.get("includeSandbox")).toBe("true");
  });

  it("reads bridge claims only for fiscal tokens", () => {
    expect(fiscalBridge(token(claims))).toEqual({ origin: claims.integratorOrigin, nonce: claims.bridgeNonce });
    expect(fiscalBridge(token({ ...claims, kind: "connect" }))).toBeNull();
    expect(fiscalBridge("invalid")).toBeNull();
  });

  it("rejects fiscal callbacks from other frames, origins, nonces, or hosts", () => {
    const frame = {};
    const event = { source: frame, origin: "https://malvo.io", data: { type: "malvo:fiscal-success", malvoBridgeNonce: "fiscal-nonce" } };
    const options = { connectToken: token(claims), mode: "fiscal" as const };
    expect(acceptsWidgetMessage(event, frame, options, claims.integratorOrigin)).toBe(true);
    expect(acceptsWidgetMessage({ ...event, source: {} }, frame, options, claims.integratorOrigin)).toBe(false);
    expect(acceptsWidgetMessage({ ...event, origin: "https://evil.example.com" }, frame, options, claims.integratorOrigin)).toBe(false);
    expect(acceptsWidgetMessage({ ...event, data: { ...event.data, malvoBridgeNonce: "other" } }, frame, options, claims.integratorOrigin)).toBe(false);
    expect(acceptsWidgetMessage(event, frame, options, "https://evil.example.com")).toBe(false);
  });
});
