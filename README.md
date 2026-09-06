# @malvo/react-connect

React component for the **hosted Malvo Connect widget** (Open Finance Brasil),
talking to your own Malvo API.

It renders the hosted widget (`{baseUrl}/connect?token=...`) in an iframe modal
and bridges its `postMessage` events to your callbacks.

## Install

```bash
npm install @malvo/react-connect
```

## Usage

The only required input is a **Connect Token** minted by *your* backend
(`POST /auth` → `apiKey` → `POST /connect_token` → `accessToken`, 30-min TTL).
Never ship your `clientId`/`clientSecret` to the browser.

```tsx
import { useState } from "react";
import { MalvoConnect } from "@malvo/react-connect";

export function ConnectBankButton({ token }: { token: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Conectar banco</button>
      {open && (
        <MalvoConnect
          connectToken={token}
          baseUrl="https://malvo.io"
          includeSandbox={process.env.NODE_ENV !== "production"}
          onSuccess={({ item }) => console.log("item", item.id)}
          onError={(err) => console.error(err.code, err.message)}
          onClose={() => setOpen(false)}
          onEvent={(e) => console.debug("event", e.type)}
        />
      )}
    </>
  );
}
```

Mounting opens the widget; unmounting closes it. All options are accepted as
props.

> **Webhooks are the source of truth.** `onSuccess` is best-effort UX — the user
> may close the tab first. Persist connections from the `item/created` /
> `item/updated` webhooks on your backend.

## Open Finance / OAuth

Banks reject iframe framing, so when an Open Finance connector is selected the
widget authorizes in a **top-level popup** and resumes automatically when it
returns. No extra setup is required; just don't block popups for your origin.

## Props

| Prop | Type | Notes |
|---|---|---|
| `connectToken` | `string` | **Required.** |
| `baseUrl` | `string` | malvo-web origin. Default `https://malvo.io`. |
| `includeSandbox` | `boolean` | Show sandbox connectors. |
| `updateItem` | `string` | Item id for an update flow. |
| `connectorTypes` / `connectorIds` / `countries` / `language` / `selectedConnectorId` | — | Filtering / UX hints. |
| `onSuccess` / `onError` / `onOpen` / `onClose` / `onEvent` | callbacks | Widget lifecycle callbacks. |

## Conexão fiscal

Para documentos fiscais, use `mode="fiscal"` e passe em `connectToken` o
`accessToken` fiscal emitido pelo seu backend. O token bancário não serve para
esse fluxo.

No servidor, crie uma conexão com `POST /fiscal/connections` e emita seu token
com `POST /fiscal/connections/{id}/connect_token`. Ao emitir um token para o
componente React, informe `integratorOrigin` com a origem exata da página que
incorpora o componente, por exemplo `https://app.suaempresa.com.br`. A API key
permanece no servidor.

```tsx
<MalvoConnect
  mode="fiscal"
  connectToken={accessToken}
  onFiscalSuccess={({ connection }) => setConnectionId(connection.id)}
  onClose={() => setOpen(false)}
/>
```

O componente abre `/connect/fiscal`, exibe a finalidade e o CNPJ e coleta o
aceite da autorização versionada. Em produção, o usuário envia um certificado
A1 `.pfx` ou `.p12` de até 64 KB e sua senha diretamente à Malvo. No sandbox,
nenhum certificado ou senha é solicitado: a autorização ativa dados fictícios.
O parâmetro `includeSandbox` não altera o ambiente fiscal, que é definido pela
aplicação na API.

`onFiscalSuccess` recebe `{ connection: { id, status: "ACTIVE" } }`. A entrega
verifica a origem da Malvo, a janela do iframe, a origem do integrador e o nonce
da sessão fiscal. O certificado, a senha e o token não são enviados aos
callbacks. Consulte o estado da conexão no backend para confirmar a operação.

Para renovar o certificado, emita um novo token para a mesma conexão e abra
novamente o componente. O token é consumido após uma autorização bem-sucedida.
Também é possível abrir o `connectUrl` retornado pela API diretamente no
navegador; sem uma origem de integração, a confirmação ocorre apenas na página.
