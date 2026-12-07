// Enigma Serviços | BI de Produção diário por e-mail (Supabase Edge Function)
// Lê todas as peças, monta o BI (bi-email.js, o mesmo do app) e envia pelo Resend
// para todos os usuários cadastrados no app (Authentication → Users).
//
// Segredos (Edge Functions → Secrets):
//   RESEND_API_KEY  chave do Resend (resend.com → API Keys)
//   BI_FROM         remetente, ex.: "BI Enigma <bi@enigmaindustria.com.br>" (domínio verificado no Resend)
//   BI_TOKEN        senha longa qualquer; o agendamento manda no cabeçalho x-bi-token
//   BI_EXTRA        (opcional) e-mails extras separados por vírgula
//   BI_EXCLUIR      (opcional) e-mails cadastrados que NÃO devem receber
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já existem em toda Edge Function.
//
// Teste manual (envia só para um endereço):  POST .../functions/v1/bi-diario?para=voce@empresa.com.br
// Envio a todos:                              POST .../functions/v1/bi-diario

import * as PDFLib from "https://esm.sh/pdf-lib@1.17.1";
import { encodeBase64 } from "jsr:@std/encoding@1/base64";

const APP = "https://lucasfvamaral23-star.github.io/apontamento-producao/";
const env = (k: string) => Deno.env.get(k) ?? "";

// carrega os geradores publicados junto com o app (bi-email.js e bi-pdf.js)
async function carregar(arquivo: string) {
  const src = await (await fetch(APP + arquivo + "?t=" + Date.now())).text();
  const g: Record<string, unknown> = {};
  new Function("globalThis", src.replace(/typeof globalThis !== "undefined" \? globalThis : this/, "globalThis"))(g);
  return g;
}

async function todasAsPecas() {
  const url = env("SUPABASE_URL"), key = env("SUPABASE_SERVICE_ROLE_KEY");
  const out: unknown[] = [];
  for (let de = 0; ; de += 1000) {
    const r = await fetch(`${url}/rest/v1/pecas?select=codigo,cliente,projeto,programacao,peso,qtd,etapas,exemplo&exemplo=eq.false&order=id`,
      { headers: { apikey: key, Authorization: `Bearer ${key}`, Range: `${de}-${de + 999}` } });
    if (!r.ok) throw new Error("pecas: " + r.status + " " + await r.text());
    const j = await r.json(); out.push(...j); if (j.length < 1000) break;
  }
  return out;
}

async function destinatarios() {
  const url = env("SUPABASE_URL"), key = env("SUPABASE_SERVICE_ROLE_KEY");
  const emails = new Set<string>();
  for (let page = 1; page < 50; page++) {
    const r = await fetch(`${url}/auth/v1/admin/users?page=${page}&per_page=200`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!r.ok) throw new Error("usuarios: " + r.status + " " + await r.text());
    const j = await r.json(); const us = j.users ?? [];
    for (const u of us) if (u.email && !u.banned_until && (u.email_confirmed_at || u.confirmed_at)) emails.add(String(u.email).toLowerCase());
    if (us.length < 200) break;
  }
  for (const e of env("BI_EXTRA").split(",")) if (e.trim()) emails.add(e.trim().toLowerCase());
  for (const e of env("BI_EXCLUIR").split(",")) emails.delete(e.trim().toLowerCase());
  return [...emails];
}

const hojeBR = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

Deno.serve(async (req) => {
  try {
    if (!env("BI_TOKEN") || req.headers.get("x-bi-token") !== env("BI_TOKEN")) return new Response("não autorizado", { status: 401 });
    if (!env("RESEND_API_KEY")) return new Response("falta o segredo RESEND_API_KEY", { status: 500 });
    const para = new URL(req.url).searchParams.get("para");
    const biEmail = (await carregar("bi-email.js")).biEmail as (p: unknown[], o: Record<string, string>) => { assunto: string; html: string; resumo: string };
    const biPdf = (await carregar("bi-pdf.js")).biPdf as (L: unknown, p: unknown[], o: Record<string, unknown>) => Promise<Uint8Array>;
    const pecas = await todasAsPecas();
    const hoje = hojeBR();
    const { assunto, html, resumo } = biEmail(pecas, { hoje, appUrl: APP });
    // PDF do dashboard completo (4 páginas A4), gerado na hora do envio
    const logoPng = new Uint8Array(await (await fetch(APP + "logo.png")).arrayBuffer());
    const pdf = await biPdf(PDFLib, pecas, { hoje, logoPng });
    const anexo = { filename: `Dashboard_Producao_Enigma_${hoje}.pdf`, content: encodeBase64(pdf) };
    const lista = para ? [para.toLowerCase()] : await destinatarios();
    const from = env("BI_FROM") || "BI Enigma <onboarding@resend.dev>";
    // um e-mail por destinatário (ninguém vê o endereço dos outros), com o PDF anexo; respeita o limite de 2 envios/s do Resend
    const enviados: string[] = [], falhas: string[] = [];
    for (const to of lista) {
      const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [to], subject: (para ? "[TESTE] " : "") + assunto, html, text: resumo + "\n\nDashboard completo em PDF anexo.\n" + APP, attachments: [anexo] }) });
      if (r.ok) enviados.push(to); else falhas.push(`${to}: ${r.status} ${await r.text()}`);
      await new Promise((ok) => setTimeout(ok, 600));
    }
    return Response.json({ ok: falhas.length === 0, pecas: pecas.length, assunto, pdf_kb: Math.round(pdf.length / 1024), enviados: enviados.length, destinatarios: enviados, falhas });
  } catch (e) {
    return Response.json({ ok: false, erro: String((e as Error)?.message ?? e) }, { status: 500 });
  }
});
