interface ImportMetaEnv {
  readonly VITE_CONVEX_URL: string
  readonly VITE_ELEVENLABS_AGENT_ID?: string
  readonly VITE_ELEVENLABS_SERVER_LOCATION?:
    | "us"
    | "global"
    | "eu-residency"
    | "in-residency"
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}