## 0.2.0

- Add `openPaymentAuthorization(authorizationUrl, { target })` — send the payer
  to a Pix payment initiation's authorization page. The redirection payment
  journey is a redirect, not the iframe widget (banks block iframing). Pair it
  with `createPaymentInitiation` in `@malvo/server`.

## 0.1.0

- Initial release.
- `MalvoConnect` React component: renders the hosted Malvo Connect widget in an
  iframe modal and bridges `malvo:success` / `malvo:error` / `malvo:close`
  events to `onSuccess` / `onError` / `onClose` / `onEvent`.
- Open Finance OAuth authorizes in a top-level popup (iframes can't frame banks)
  and resumes automatically.
