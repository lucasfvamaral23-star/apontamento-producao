# Enigma Serviços | Apontamento de Produção

App web de apontamento de produção (estruturas metálicas e spools), com:

- Menus **Cliente → Projeto → Programação**
- 9 etapas com data prevista e data real: Corte, Montagem, Inspeção Dimensional, Solda, Inspeção de Solda, Acabamento, Jato e Pintura, Inspeção de Pintura, Expedição
- **Login**: o *apontador* registra; os *leitores* só visualizam
- **Tempo real**: todo apontamento aparece na hora para todos que estão com o app aberto
- Desenhos (PDF/imagem) guardados com acesso restrito
- **Relatório gerencial** gravado pelo agente Claude, exibido no topo do app

Hospedagem: **GitHub Pages** (site) + **Supabase** (banco, login, arquivos e tempo real), ambos no plano gratuito.

---

## Passo 1 — Supabase (banco e login)

1. Crie uma conta em https://supabase.com e clique em **New project** (região: *South America (São Paulo)*). Anote a senha do banco num lugar seguro.
2. Abra **SQL Editor → New query**, cole todo o conteúdo de `supabase/01-estrutura.sql` e clique em **Run**.
3. (Opcional) Rode `supabase/03-exemplos.sql` para carregar as 12 peças de exemplo.
4. **Authentication → Sign In / Providers → Email**: deixe o e-mail ativo e **desligue “Allow new users to sign up”** (só você cria os acessos).
5. **Authentication → Users → Add user → Create new user**: crie o usuário do apontador e os dos leitores (marque *Auto Confirm User*).
6. Edite e rode `supabase/02-definir-apontador.sql` para tornar o apontador quem registra as etapas.
7. **Authentication → URL Configuration → Site URL**: coloque o endereço do GitHub Pages (Passo 2), para o link de “Esqueci a senha” funcionar.
8. **Project Settings → API**: copie a **Project URL** e a **anon public key** (ou *publishable key*).

## Passo 2 — GitHub Pages (site)

1. Crie um repositório **público** no GitHub, por exemplo `apontamento-producao`.
2. Envie todos os arquivos desta pasta (inclusive `.nojekyll`).
3. Edite `config.js` com a Project URL e a anon key do Passo 1.
4. **Settings → Pages → Build and deployment**: *Deploy from a branch*, branch `main`, pasta `/ (root)` → **Save**.
5. Em 1–2 minutos o app fica em `https://SEU-USUARIO.github.io/apontamento-producao/`.

> O repositório é público, mas **não contém dados nem senhas**: a anon key é pública por natureza e o acesso aos dados é controlado pelo login e pelas regras do banco (RLS).
> **Nunca** coloque a *service_role / secret key* no `config.js`.

## Importar em lote

- **Importar programação**: cole linhas do Excel (uma programação por vez, só datas previstas).
- **Importar arquivo**: escolha um `.csv`, `.xlsx` ou `.xlsb` com milhares de peças de uma vez. Aceita:
  - o mesmo formato do **Exportar CSV** (Cliente, Projeto, Programação, Código… e, por etapa, `prev`, `real` e `obs`);
  - a planilha **Controle de Fabricação** (ITEM, MODULO, JOB CARD, TAG SUP, Assembly TAG, Total Weight Kg, CUTTING, FIT UP, WELD, NDT, Paint date, Romaneio, NF, Date): CUTTING → Corte, FIT UP → Montagem, WELD → Solda, NDT → Inspeção de solda, Paint date → Jato e pintura, Date do romaneio → Expedição (romaneio e NF na observação). Cada JOB CARD vira uma programação.
- Peças já existentes (mesmo código no mesmo projeto) são atualizadas, sem duplicar.
- No modo demonstração os dados ficam no IndexedDB do navegador; na versão online são gravados no Supabase em lotes de 500.

## Romaneio de expedição

1. Rode **uma vez** `supabase/04-romaneios.sql` no Supabase (SQL Editor) — cria a tabela `romaneios` com numeração sequencial única.
2. No app, clique em **Romaneio**, marque as peças na lista (ou use **Ler QR Code** com “Adicionar ao romaneio cada peça lida”) e clique em **Gerar romaneio**.
3. Preencha transporte e NF; o PDF sai em A4 paisagem com TAG, descrição, programação, quantidade e peso. Opcionalmente o app dá baixa na Expedição com a data de hoje e anota “Romaneio Nº” na observação.
4. Para reimprimir, informe o número no rodapé da janela **Gerar romaneio**.

## BI de Produção por e-mail (automático)

Todo dia útil às 7h30 (Brasília) o Supabase gera o BI (`bi-email.js`) e o dashboard completo em PDF anexo (`bi-pdf.js`, 4 páginas A4) e envia, pelo Resend, para todos os usuários cadastrados em Authentication → Users.

1. **Resend** (resend.com): crie a conta, em *Domains* adicione `enigmaindustria.com.br` e cadastre no DNS os registros que ele mostrar; em *API Keys* crie uma chave (Sending access).
2. **Supabase → Edge Functions**: publique `supabase/functions/bi-diario/index.ts` com o nome `bi-diario` e **desligue “Verify JWT”** (a função confere o próprio token).
3. **Edge Functions → Secrets**: `RESEND_API_KEY`, `BI_FROM` (ex.: `BI Enigma <bi@enigmaindustria.com.br>`), `BI_TOKEN` (uma senha longa qualquer). Opcionais: `BI_EXTRA`, `BI_EXCLUIR`.
4. **SQL Editor**: rode `supabase/05-bi-agendamento.sql` trocando `TROQUE_PELO_BI_TOKEN` pelo mesmo `BI_TOKEN`.
5. Teste: `POST https://<projeto>.supabase.co/functions/v1/bi-diario?para=seu@email` com o cabeçalho `x-bi-token`.

## Acessos

| Papel | O que faz | Como criar |
|---|---|---|
| Apontador | Registra etapas, cadastra/importa peças, envia desenhos | Add user + `02-definir-apontador.sql` |
| Leitor | Vê tudo em tempo real e exporta CSV | Só Add user (todo usuário novo é leitor) |

Para deixar a **visualização aberta sem login**, veja o comentário “LEITURA” em `01-estrutura.sql` e use `EXIGIR_LOGIN: false` no `config.js`.

## Engenheiro de Planejamento (agente Claude)

O agente **Engenheiro de Planejamento** lê as peças no Supabase, analisa atrasos, gargalos e previsão de expedição, grava o texto na tabela `relatorios` (aparece no app para todos, na hora) e pode enviar por e-mail. Ele roda em horários agendados (por turno) e sob demanda, quando você pedir no chat. Instruções em `agente/relatorio-gerencial.md`.

## Limites do plano gratuito (conferir no site do Supabase)

- Projeto gratuito é **pausado após ~7 dias sem nenhum acesso**; com uso diário, não pausa.
- Banco de 500 MB e 1 GB de arquivos — sobra para milhares de peças e centenas de desenhos.
