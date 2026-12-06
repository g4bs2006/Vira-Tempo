/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  /** "exemplo" usa os dados de exemplo em memória, sem login (testes e capturas). */
  readonly VITE_DADOS?: string
}
