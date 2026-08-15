/**
 * Payment initiation (Pix / ITP) helpers.
 *
 * The **redirection** payment journey is NOT rendered in the Connect iframe:
 * the payer authorizes on their own bank, which blocks iframing its
 * authorization page. Use {@link MalvoConnect} for data consent; use this to
 * send the payer to a payment initiation's `authorizationUrl`.
 *
 * Create the initiation on your backend with the server SDK
 * (`createPaymentInitiation`), then hand its `authorizationUrl` to the browser.
 */

export interface OpenPaymentAuthorizationOptions {
  /**
   * Where to open the bank's authorization page. Defaults to `"self"` (a
   * full-page navigation in the current tab); `"blank"` opens a popup/new tab.
   */
  target?: "self" | "blank";
}

/**
 * Send the payer to a payment initiation's single-use `authorizationUrl`.
 * Returns the opened `Window` for `target: "blank"`, or `null` for `"self"`.
 *
 * ```ts
 * // backend: const { authorizationUrl } = await malvo.createPaymentInitiation({ ... });
 * openPaymentAuthorization(authorizationUrl);
 * ```
 */
export function openPaymentAuthorization(
  authorizationUrl: string,
  options: OpenPaymentAuthorizationOptions = {},
): Window | null {
  if (!authorizationUrl) {
    throw new Error("openPaymentAuthorization: authorizationUrl is required");
  }
  if (options.target === "blank") {
    return window.open(authorizationUrl, "_blank", "noopener,noreferrer");
  }
  window.location.assign(authorizationUrl);
  return null;
}
