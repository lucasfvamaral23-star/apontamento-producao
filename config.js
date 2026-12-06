// Configuração do app — Enigma Serviços | Apontamento de Produção
// Preencha com os dados do seu projeto Supabase (Project Settings → API).
// A "anon public key" é feita para ficar em páginas públicas: a segurança vem das regras (RLS) do banco.
// NUNCA coloque aqui a "service_role" / "secret key".
window.APP_CONFIG = {
  SUPABASE_URL: "",        // ex.: "https://abcdxyz.supabase.co"
  SUPABASE_ANON_KEY: "",   // ex.: "eyJhbGciOi..." ou "sb_publishable_..."
  EXIGIR_LOGIN: true       // true = só quem tem login vê os dados; false = qualquer um com o link vê (apontar continua exigindo login)
};
