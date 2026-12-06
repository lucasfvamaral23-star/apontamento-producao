// Configuração do app — Enigma Serviços | Apontamento de Produção
// Preencha com os dados do seu projeto Supabase (Project Settings → API).
// A "anon public key" é feita para ficar em páginas públicas: a segurança vem das regras (RLS) do banco.
// NUNCA coloque aqui a "service_role" / "secret key".
window.APP_CONFIG = {
  SUPABASE_URL: "https://vaipqfsmkfvrxluulros.supabase.co",        // ex.: "https://abcdxyz.supabase.co"
  SUPABASE_ANON_KEY: "sb_publishable_LBjqZlbxdlwVuU8k-a6ozA_J1GPNcT8",   // ex.: "eyJhbGciOi..." ou "sb_publishable_..."
  EXIGIR_LOGIN: true       // true = só quem tem login vê os dados; false = qualquer um com o link vê (apontar continua exigindo login)
};
