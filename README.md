# TanStack Start + shadcn/ui

This is a template for a new TanStack Start project with React, TypeScript, and shadcn/ui.

## Environment

Parla currently expects these client-side environment variables:

- `VITE_CONVEX_URL` for the existing Convex data connection.
- `VITE_ELEVENLABS_AGENT_ID` for the public ElevenLabs agent used by the live conversation page.
- `VITE_ELEVENLABS_SERVER_LOCATION` optional, defaults to `us`. Supported values are `us`, `global`, `eu-residency`, and `in-residency`.

For conversation recap post-processing, the server can also use:

- `CONVEX_URL` optional server-side alias for the Convex deployment URL. If omitted, the recap route falls back to `VITE_CONVEX_URL`.
- `OLLAMA_BASE_URL` optional, defaults to the provider default `http://127.0.0.1:11434/api`.
- `OLLAMA_MODEL` optional, defaults to `llama3.2`.

The current live conversation implementation assumes a public ElevenLabs agent ID in the browser. If you switch to a private/authenticated agent later, add a server endpoint that exchanges your secret API key for a signed session token instead of exposing credentials client-side.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```
