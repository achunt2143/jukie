/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Apple Music developer token (JWT). Set it in .env.local. */
  readonly VITE_MUSICKIT_DEV_TOKEN?: string;
}
