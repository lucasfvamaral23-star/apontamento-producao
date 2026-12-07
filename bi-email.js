/* Enigma Serviços | BI de Produção por e-mail
   biEmail(pecas, opcoes) -> { assunto, html }
   - pecas: linhas da tabela "pecas" (codigo, cliente, projeto, programacao, peso, qtd, etapas)
   - opcoes: { hoje:"AAAA-MM-DD", appUrl:"https://...", escopo:"texto" }
   HTML só com tabelas e estilos embutidos (Gmail, Outlook, celular). Sem dependências: roda no navegador, no Node e no Deno. */
(function (root) {
  const ST = [["corte","Corte"],["montagem","Montagem"],["dimensional","Inspeção dimensional"],["solda","Solda"],["insp_solda","Inspeção de solda"],["acabamento","Acabamento"],["pintura","Jato e pintura"],["insp_pintura","Inspeção de pintura"],["expedicao","Expedição"]];
  const PESO_ET = {corte:10,montagem:15,dimensional:5,solda:25,insp_solda:5,acabamento:5,pintura:20,insp_pintura:5,expedicao:10};
  const SETORES = [["Corte","Eliel",["corte"]],["Montagem","Rodrigo",["montagem"]],["Solda","Sebastião",["solda"]],["Acabamento e Pintura","Leandro",["acabamento","pintura"]],["Expedição","José Luis",["expedicao"]]];
  const ENC = {}; for (const [st,nm,ks] of SETORES) for (const k of ks) ENC[k] = nm;
  const MES = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
  const NAVY = "#00007f", RED = "#e00000", INK = "#0b0b3c", MUT = "#5d6185", LINE = "#e3e5f0", SOFT = "#f5f6fb";

  const isD = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v);
  const et = (p,k) => (p.etapas && p.etapas[k]) || {};
  const wt = p => (Number(p.peso)||0) * (Number(p.qtd)||1);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const pad = n => String(n).padStart(2,"0");
  const dOf = s => new Date(+s.slice(0,4), +s.slice(5,7)-1, +s.slice(8,10));
  const iso = d => d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
  const monday = s => { const d = dOf(s); d.setDate(d.getDate()-((d.getDay()+6)%7)); return iso(d); };
  const addD = (s,n) => { const d = dOf(s); d.setDate(d.getDate()+n); return iso(d); };
  const mAdd = (m,n) => { const d = new Date(+m.slice(0,4), +m.slice(5,7)-1+n, 1); return d.getFullYear()+"-"+pad(d.getMonth()+1); };
  const fd = s => s.slice(8,10)+"/"+s.slice(5,7);
  const pct = (a,b) => b ? a/b*100 : 0;

  function biModel(pecas, op) {
    op = op || {};
    const hoje = op.hoje || iso(new Date()), cm = hoje.slice(0,7), wk0 = monday(hoje);
    const appUrl = op.appUrl || "https://lucasfvamaral23-star.github.io/apontamento-producao/";
    const base = (pecas||[]).filter(p => p && !p.exemplo);
    const tot = base.reduce((a,p)=>a+wt(p),0), nP = base.length;
    const escopo = op.escopo || (() => { const u = [...new Set(base.map(p => (p.cliente||"")+" › "+(p.projeto||"")))]; return u.length>2 ? u.length+" projetos" : u.join(" · "); })();

    /* ---- cálculos ---- */
    const S = ST.map(([k,n]) => { let dk=0,dn=0,lk=0,ln=0,wk=0,wn=0; for (const p of base) { const e = et(p,k); if (isD(e.real)) { dk+=wt(p); dn++; if (e.real>=wk0){wk+=wt(p);wn++} } else if (isD(e.prev) && e.prev<hoje) { lk+=wt(p); ln++; } } return {k,n,dk,dn,lk,ln,wk,wn}; });
    const earned = S.reduce((a,x)=>a+x.dk*PESO_ET[x.k]/100,0), fis = pct(earned,tot);
    let late=0,lateK=0,ship=0,shipK=0,wip=0,wipK=0;
    for (const p of base) { const W = wt(p); const lt = ST.some(([k]) => { const e = et(p,k); return !isD(e.real) && isD(e.prev) && e.prev<hoje; });
      if (lt) { late++; lateK+=W; } if (isD(et(p,"expedicao").real)) { ship++; shipK+=W; } else if (ST.some(([k]) => isD(et(p,k).real))) { wip++; wipK+=W; } }
    const ev = []; for (const p of base) { const W = wt(p); for (const [k] of ST) { const e = et(p,k); if (isD(e.real)) ev.push([e.real.slice(0,10),k,W,W*PESO_ET[k]/100]); } }
    const months = []; for (let i=5;i>=0;i--) months.push(mAdd(cm,-i));
    const weeks = []; for (let i=7;i>=0;i--) weeks.push(addD(wk0,-7*i));
    const agg = (kf, keys) => { const o = {}; for (const x of keys) o[x] = {e:0,kg:{},n:{}}; for (const [d,k,W,f] of ev) { const r = o[kf(d)]; if (!r) continue; r.e+=f; r.kg[k]=(r.kg[k]||0)+W; r.n[k]=(r.n[k]||0)+1; } return o; };
    const AM = agg(d=>d.slice(0,7), months), AW = agg(monday, weeks);
    const SE = SETORES.map(([st,nm,ks]) => { let dn=0,dk=0,ln=0,lk=0,wK=0,mK=0; for (const p of base) { const W = wt(p), rs = ks.map(k=>et(p,k).real);
      if (rs.every(isD)) { dn++; dk+=W; const last = rs.slice().sort().pop(); if (last>=wk0) wK+=W; if (last.slice(0,7)===cm) mK+=W; }
      if (ks.some(k => { const e = et(p,k); return !isD(e.real) && isD(e.prev) && e.prev<hoje; })) { ln++; lk+=W; } } return {st,nm,ks,dn,dk,ln,lk,wK,mK}; });
    const gp = new Map(); for (const p of base) { const key = p.programacao || "(sem programação)"; let r = gp.get(key); if (!r) { r = {n:0,kg:0,e:0,ship:0,late:0}; gp.set(key,r); }
      const W = wt(p); r.n++; r.kg+=W; for (const [k] of ST) if (isD(et(p,k).real)) r.e+=W*PESO_ET[k]/100; if (isD(et(p,"expedicao").real)) r.ship+=W;
      if (ST.some(([k]) => { const e = et(p,k); return !isD(e.real) && isD(e.prev) && e.prev<hoje; })) r.late++; }
    const progs = [...gp.entries()].sort((a,b)=>b[1].kg-a[1].kg).slice(0,10);
    /* gargalo: etapa (de produção) com mais peso parado esperando por ela */
    let garg = null; { const used = ST.filter(([k]) => S.find(x=>x.k===k).dn >= Math.max(1, nP*0.02)); for (let i=1;i<used.length;i++) { const [k,n] = used[i], prevK = used[i-1][0]; let w=0; for (const p of base) if (isD(et(p,prevK).real) && !isD(et(p,k).real) && !isD(et(p,"expedicao").real)) w+=wt(p); if (!garg || w>garg.w) garg = {k,n,w}; } }

    return {hoje,cm,wk0,appUrl,tot,nP,escopo,S,fis,late,lateK,ship,shipK,wip,wipK,months,weeks,AM,AW,SE,progs,garg};
  }
  function biRender(m, o) {
    o = o || {};
    const {hoje,cm,wk0,appUrl,tot,nP,escopo,S,fis,late,lateK,ship,shipK,wip,wipK,months,weeks,AM,AW,SE,progs,garg} = m;
    const nf1 = new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}), nf0 = new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0});
    const nf2 = new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:2});
    const kg = v => tot >= 10000 ? nf2.format(v/1000)+" t" : nf1.format(v)+" kg";
    const pf = v => nf1.format(v)+"%";
    /* ---- peças de layout ---- */
    const bar = (v, c) => { const w = Math.round(Math.max(0, Math.min(100, v))); return `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr>${w>0?`<td width="${w}%" style="background:${c||NAVY};height:8px;font-size:0;line-height:0;border-radius:4px">&nbsp;</td>`:""}${w<100?`<td style="background:#e6e8f3;height:8px;font-size:0;line-height:0;border-radius:4px">&nbsp;</td>`:""}</tr></table>`; };
    const h2 = (t, sub) => `<tr><td style="padding:26px 28px 8px"><div style="font:700 17px/1.2 Arial,sans-serif;color:${NAVY}">${t}</div>${sub?`<div style="font:12px/1.4 Arial,sans-serif;color:${MUT};margin-top:3px">${sub}</div>`:""}</td></tr>`;
    const th = (t, al) => `<th align="${al||"left"}" style="font:700 10px Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:${MUT};padding:6px 6px;border-bottom:2px solid ${NAVY}">${t}</th>`;
    const td = (t, al, ex) => `<td align="${al||"left"}" style="font:13px/1.35 Arial,sans-serif;color:${INK};padding:7px 6px;border-bottom:1px solid ${LINE};${ex||""}">${t}</td>`;
    const small = t => `<div style="font:11px Arial,sans-serif;color:${MUT}">${t}</div>`;
    const tbl = (head, rows) => `<tr><td style="padding:0 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${head}${rows}</table></td></tr>`;
    const tile = (v, l, s, hero, warn) => `<td width="33.33%" valign="top" style="padding:5px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;background:${hero?NAVY:"#ffffff"};border:1px solid ${hero?NAVY:LINE};border-left:4px solid ${hero?RED:warn?RED:NAVY};border-radius:10px"><tr><td style="padding:12px 14px"><div style="font:700 10px Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:${hero?"#b8bbf0":MUT}">${l}</div><div style="font:700 ${String(v).length>10?22:26}px/1.15 Arial,sans-serif;color:${hero?"#ffffff":warn?RED:INK};margin:4px 0 2px">${esc(v)}</div><div style="font:12px Arial,sans-serif;color:${hero?"#c9ccf4":MUT}">${s}</div></td></tr></table></td>`;
    const hl = (lbl, r) => { const c = [["corte","cortados"],["solda","soldados"],["pintura","pintados"],["expedicao","expedidos"]];
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;border:1px solid ${LINE};border-radius:10px;background:${SOFT}"><tr><td style="padding:12px 14px"><div style="font:700 10px Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:${MUT}">${lbl}</div><div style="font:700 22px Arial,sans-serif;color:${NAVY};margin:4px 0">+${pf(pct(r.e,tot))} <span style="font:12px Arial,sans-serif;color:${MUT}">de avanço físico</span></div>${c.map(([k,l])=>`<div style="font:13px/1.6 Arial,sans-serif;color:${INK}"><b>${esc(kg(r.kg[k]||0))}</b>&nbsp;<span style="color:${MUT}">${l} · ${r.n[k]||0} peças</span></div>`).join("")}</td></tr></table>`; };

    const stRows = S.map(x => { const p = pct(x.dk,tot); return `<tr>${td(`<b>${esc(x.n)}</b>${small(ENC[x.k]?"Enc. "+esc(ENC[x.k]):"Qualidade")}`)}${td(nf0.format(x.dn)+" / "+nf0.format(nP),"right")}${td(bar(p),"left","width:30%")}${td(`<b>${pf(p)}</b>`,"right")}${td(x.ln?`<span style="color:${RED};font-weight:700">${nf0.format(x.ln)}</span>`:`<span style="color:#b9bcd3">—</span>`,"right")}</tr>`; }).join("");
    const seRows = SE.map(x => { const p = pct(x.dk,tot); return `<tr>${td(`<b>${esc(x.st)}</b>${small("Enc. "+esc(x.nm))}`)}${td(bar(p,"#3a3ad0"),"left","width:26%")}${td(`<b>${pf(p)}</b>`,"right")}${td(esc(kg(x.wK)),"right")}${td(esc(kg(x.mK)),"right")}${td(x.ln?`<span style="color:${RED};font-weight:700">${nf0.format(x.ln)}</span>`:`<span style="color:#b9bcd3">—</span>`,"right")}</tr>`; }).join("");
    const mMax = Math.max(0.1, ...months.map(m => pct(AM[m].e,tot)));
    const mRows = months.map(m => { const v = pct(AM[m].e,tot), cur = m===cm; return `<tr>${td(`<b>${MES[+m.slice(5,7)-1]}/${m.slice(2,4)}</b>${cur?`&nbsp;<span style="color:${RED};font-size:11px">atual</span>`:""}`,"left",cur?`background:${SOFT}`:"")}${td(bar(v/mMax*100, cur?NAVY:"#3a3ad0"),"left",`width:34%;${cur?`background:${SOFT}`:""}`)}${td(`<b>${pf(v)}</b>`,"right",cur?`background:${SOFT}`:"")}${td(esc(kg(AM[m].kg.solda||0)),"right",cur?`background:${SOFT}`:"")}${td(esc(kg(AM[m].kg.expedicao||0)),"right",cur?`background:${SOFT}`:"")}</tr>`; }).join("");
    const wMax = Math.max(0.1, ...weeks.map(w => pct(AW[w].e,tot)));
    const wRows = weeks.map(w => { const v = pct(AW[w].e,tot), cur = w===wk0; return `<tr>${td(`<b>${fd(w)}–${fd(addD(w,6))}</b>${cur?`&nbsp;<span style="color:${RED};font-size:11px">atual</span>`:""}`,"left",cur?`background:${SOFT}`:"")}${td(bar(v/wMax*100, cur?NAVY:"#3a3ad0"),"left",`width:34%;${cur?`background:${SOFT}`:""}`)}${td(`<b>${pf(v)}</b>`,"right",cur?`background:${SOFT}`:"")}${td(esc(kg(AW[w].kg.solda||0)),"right",cur?`background:${SOFT}`:"")}${td(esc(kg(AW[w].kg.expedicao||0)),"right",cur?`background:${SOFT}`:"")}</tr>`; }).join("");
    const pRows = progs.map(([k,r]) => { const f = pct(r.e,r.kg); return `<tr>${td(`<b>${esc(k)}</b>`)}${td(nf0.format(r.n),"right")}${td(esc(kg(r.kg)),"right")}${td(bar(f),"left","width:24%")}${td(`<b>${pf(f)}</b>`,"right")}${td(pf(pct(r.ship,r.kg)),"right")}${td(r.late?`<span style="color:${RED};font-weight:700">${r.late}</span>`:`<span style="color:#b9bcd3">—</span>`,"right")}</tr>`; }).join("");

    const dataTxt = dOf(hoje).toLocaleDateString("pt-BR",{weekday:"long",day:"2-digit",month:"long",year:"numeric"});
    const logo = o.logo || appUrl.replace(/\/?$/,"/")+"logo.png";
    const prev = `Avanço físico ${pf(fis)} · ${kg(shipK)} expedidos (${pf(pct(shipK,tot))}) · ${nf0.format(late)} peças com atraso`;

    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BI de Produção</title></head>
<body style="margin:0;padding:0;background:#eceef6">
<div style="display:none;mso-hide:all;max-height:0;overflow:hidden;color:#eceef6">${esc(prev)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eceef6"><tr><td align="center" style="padding:24px 10px">
<table role="presentation" width="680" cellpadding="0" cellspacing="0" style="width:100%;max-width:680px;background:#ffffff;border-radius:14px;overflow:hidden;border-collapse:separate">
<tr><td style="height:4px;background:${RED};font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="background:${NAVY};padding:22px 28px">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
  <td width="64" valign="middle"><img src="${esc(logo)}" width="56" alt="Enigma" style="display:block;background:#fff;border-radius:8px;padding:4px"></td>
  <td valign="middle" style="padding-left:14px"><div style="font:700 11px Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#ff8a8a">BI de Produção</div>
   <div style="font:700 22px/1.2 Arial,sans-serif;color:#ffffff">Enigma Serviços — avanço da fabricação</div>
   <div style="font:13px Arial,sans-serif;color:#c9ccf4;margin-top:4px">${esc(escopo)} · ${esc(dataTxt)}</div></td>
 </tr></table></td></tr>
<tr><td style="padding:18px 23px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
 ${tile(pf(fis),"Avanço físico","ponderado por peso e etapa",true)}${tile(nf0.format(nP),"Peças programadas",esc(kg(tot))+" programados")}${tile(kg(shipK),"Peso expedido",pf(pct(shipK,tot))+" do total · "+nf0.format(ship)+" peças")}
 </tr><tr>
 ${tile(nf0.format(wip),"Em produção",esc(kg(wipK))+" em processo")}${tile(nf0.format(late),"Com etapa atrasada",esc(kg(lateK))+" em atraso",false,late>0)}${tile(garg?garg.n:"—","Gargalo atual",garg?esc(kg(garg.w))+" aguardando":"",false,false)}
 </tr></table></td></tr>
${h2("Destaques do período")}
<tr><td style="padding:0 23px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="50%" valign="top" style="padding:5px">${hl("Semana atual · "+fd(wk0)+" a "+fd(addD(wk0,6)),AW[wk0])}</td><td width="50%" valign="top" style="padding:5px">${hl("Mês atual · "+MES[+cm.slice(5,7)-1]+"/"+cm.slice(2,4),AM[cm])}</td></tr></table></td></tr>
${h2("Avanço por etapa","peças e % do peso com data real em cada etapa")}
${tbl(`<tr>${th("Etapa")}${th("Peças","right")}${th("")}${th("% peso","right")}${th("Atrasadas","right")}</tr>`, stRows)}
${h2("Por setor","peça concluída no setor = todas as etapas do setor com data real")}
${tbl(`<tr>${th("Setor")}${th("")}${th("% peso","right")}${th("Semana","right")}${th("Mês","right")}${th("Atrasadas","right")}</tr>`, seRows)}
${h2("Análise mensal","avanço físico realizado em cada mês · últimos 6 meses")}
${tbl(`<tr>${th("Mês")}${th("")}${th("Avanço","right")}${th("Soldado","right")}${th("Expedido","right")}</tr>`, mRows)}
${h2("Análise semanal","avanço físico realizado em cada semana · últimas 8 semanas")}
${tbl(`<tr>${th("Semana")}${th("")}${th("Avanço","right")}${th("Soldado","right")}${th("Expedido","right")}</tr>`, wRows)}
${h2("Maiores programações","10 maiores por peso")}
${tbl(`<tr>${th("Programação")}${th("Peças","right")}${th("Peso","right")}${th("")}${th("Avanço","right")}${th("Exped.","right")}${th("Atras.","right")}</tr>`, pRows)}
<tr><td align="center" style="padding:28px 28px 8px"><table role="presentation" align="center" cellpadding="0" cellspacing="0"><tr><td style="background:${RED};border-radius:10px;padding:13px 26px"><a href="${esc(appUrl)}" style="color:#ffffff;font:700 14px Arial,sans-serif;text-decoration:none">Abrir o app de apontamento</a></td></tr></table>
 <div style="font:12px Arial,sans-serif;color:${MUT};margin-top:8px">O <b>dashboard completo em PDF</b> (4 páginas) segue anexo a este e-mail.</div></td></tr>
<tr><td style="padding:18px 28px 24px;border-top:1px solid ${LINE}"><div style="font:11px/1.5 Arial,sans-serif;color:#8a8eab">Avanço físico ponderado pelo peso de cada peça e pelo peso de cada etapa: ${ST.map(([k])=>k.replace("_"," ")).map((n,i)=>ST[i][1]+" "+PESO_ET[ST[i][0]]+"%").join(" · ")}. Atrasada = etapa com data prevista vencida e sem data real. Mensagem automática do app de Apontamento de Produção — Enigma Serviços LTDA.</div></td></tr>
</table></td></tr></table></body></html>`;
    /* compatibilidade com Outlook (motor do Word): fontes por extenso e fundos também como bgcolor */
    const outlook = h => h.replace(/<(td|table|th)([^>]*?) style="([^"]*)"/g, (m0, tag, attrs, st) => {
        const bg = /(?:^|;)\s*background(?:-color)?:\s*(#[0-9a-fA-F]{3,6})/.exec(st);
        return `<${tag}${attrs}${bg && !/bgcolor=/.test(attrs) ? ` bgcolor="${bg[1]}"` : ""} style="${st}"`; })
      .replace(/style="([^"]*)"/g, (m0, st) => 'style="' + st.split(";").map(d => {
        const i = d.indexOf(":"); if (i < 0) return d; const k = d.slice(0,i).trim(), v = d.slice(i+1).trim();
        if (k === "background" && /^#[0-9a-fA-F]{3,6}$/.test(v)) return "background-color:" + v;
        if (k !== "font") return d;
        const mm = /^(?:(\d{3}|bold)\s+)?(\d+px)(?:\/([\d.]+))?\s+(.+)$/.exec(v); if (!mm) return d;
        return [mm[1] ? "font-weight:" + mm[1] : "", "font-size:" + mm[2], mm[3] ? "line-height:" + mm[3] : "", "font-family:" + mm[4]].filter(Boolean).join(";");
      }).join(";") + '"');
    const assunto = `BI de Produção Enigma — ${fd(hoje)}/${hoje.slice(0,4)} · avanço ${pf(fis)} · ${nf0.format(late)} peças com atraso`;
    return { assunto, html: outlook(html), resumo: prev };
  }
  const biEmail = (pecas, op) => biRender(biModel(pecas, op));
  if (typeof module !== "undefined" && module.exports) module.exports = { biEmail, biModel, biRender };
  root.biEmail = biEmail; root.biModel = biModel; root.biRender = biRender;
})(typeof globalThis !== "undefined" ? globalThis : this);
