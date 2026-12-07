/* Enigma Serviços | Dashboard de avanço em PDF (A4 paisagem, 4 páginas), gerado sem navegador.
   await biPdf(PDFLib, pecas, { hoje:"AAAA-MM-DD", escopo }) -> Uint8Array
   PDFLib = biblioteca pdf-lib (Node: require("pdf-lib"); Deno: import * as PDFLib from "https://esm.sh/pdf-lib@1.17.1").
   Mesmo critério do botão "Imprimir dashboard" do app. */
(function (root) {
  const ST = [["corte","Corte"],["montagem","Montagem"],["dimensional","Inspeção dimensional"],["solda","Solda"],["insp_solda","Inspeção de solda"],["acabamento","Acabamento"],["pintura","Jato e pintura"],["insp_pintura","Inspeção de pintura"],["expedicao","Expedição"]];
  const SHORT = {corte:"Corte",montagem:"Montagem",dimensional:"Insp. dimens.",solda:"Solda",insp_solda:"Insp. solda",acabamento:"Acabamento",pintura:"Jato e pintura",insp_pintura:"Insp. pintura",expedicao:"Expedição"};
  const PESO_ET = {corte:10,montagem:15,dimensional:5,solda:25,insp_solda:5,acabamento:5,pintura:20,insp_pintura:5,expedicao:10};
  const SETORES = [["Corte","Eliel",["corte"]],["Montagem","Rodrigo",["montagem"]],["Solda","Sebastião",["solda"]],["Acabamento e Pintura","Leandro",["acabamento","pintura"]],["Expedição","José Luis",["expedicao"]]];
  const ENC = {}; for (const [st,nm,ks] of SETORES) for (const k of ks) ENC[k] = nm;
  const MES = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
  const isD = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v);
  const et = (p,k) => (p.etapas && p.etapas[k]) || {};
  const wt = p => (Number(p.peso)||0) * (Number(p.qtd)||1);
  const pad = n => String(n).padStart(2,"0");
  const dOf = s => new Date(+s.slice(0,4), +s.slice(5,7)-1, +s.slice(8,10));
  const iso = d => d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
  const monday = s => { const d = dOf(s); d.setDate(d.getDate()-((d.getDay()+6)%7)); return iso(d); };
  const addD = (s,n) => { const d = dOf(s); d.setDate(d.getDate()+n); return iso(d); };
  const mAdd = (m,n) => { const d = new Date(+m.slice(0,4), +m.slice(5,7)-1+n, 1); return d.getFullYear()+"-"+pad(d.getMonth()+1); };
  const fd = s => s.slice(8,10)+"/"+s.slice(5,7);
  const mLab = m => MES[+m.slice(5,7)-1]+"/"+m.slice(2,4);
  const pct = (a,b) => b ? a/b*100 : 0;
  const niceMax = v => { if (v<=0) return 1; const e = 10**Math.floor(Math.log10(v)), f = v/e; return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e; };
  const clean = s => String(s ?? "").replace(/›/g, ">").replace(/[^\x20-\x7E -ÿ–—‘’“”•…€]/g, "");

  function pdfModel(pecas, op) {
    op = op || {};
    const hoje = op.hoje || iso(new Date()), cm = hoje.slice(0,7), wk0 = monday(hoje);
    const base = (pecas||[]).filter(p => p && !p.exemplo);
    const tot = base.reduce((a,p)=>a+wt(p),0), nP = base.length, nU = base.reduce((a,p)=>a+(Number(p.qtd)||1),0);
    const escopo = op.escopo || (() => { const u = [...new Set(base.map(p => (p.cliente||"")+" > "+(p.projeto||"")))]; return u.length>2 ? u.length+" projetos" : u.join(" · "); })();

    /* ---------- cálculos (mesmos do dashboard do app) ---------- */
    const S = ST.map(([k,n]) => { let dk=0,dn=0,lk=0,ln=0; for (const p of base) { const e = et(p,k); if (isD(e.real)) { dk+=wt(p); dn++; } else if (isD(e.prev) && e.prev<hoje) { lk+=wt(p); ln++; } } return {k,n,dk,dn,lk,ln}; });
    const earned = S.reduce((a,x)=>a+x.dk*PESO_ET[x.k]/100,0), fis = pct(earned,tot);
    let late=0,lateK=0,shipN=0,shipK=0,wip=0,wipK=0,nIni=0,nIniK=0;
    for (const p of base) { const W = wt(p); if (ST.some(([k]) => { const e = et(p,k); return !isD(e.real) && isD(e.prev) && e.prev<hoje; })) { late++; lateK+=W; }
      if (isD(et(p,"expedicao").real)) { shipN++; shipK+=W; } else if (ST.some(([k]) => isD(et(p,k).real))) { wip++; wipK+=W; } else { nIni++; nIniK+=W; } }
    const ev = [], pv = []; for (const p of base) { const W = wt(p); for (const [k] of ST) { const e = et(p,k), f = W*PESO_ET[k]/100; if (isD(e.real)) ev.push([e.real.slice(0,10),k,W,f]); if (isD(e.prev)) pv.push([e.prev.slice(0,10),k,W,f]); } }
    const agg = (list, kf, keys) => { const o = {}; for (const x of keys) o[x] = {e:0,kg:{},n:{}}; for (const [d,k,W,f] of list) { const r = o[kf(d)]; if (!r) continue; r.e+=f; r.kg[k]=(r.kg[k]||0)+W; r.n[k]=(r.n[k]||0)+1; } return o; };
    const months = []; for (let i=11;i>=0;i--) months.push(mAdd(cm,-i));
    const AM = agg(ev, d=>d.slice(0,7), months), PM = agg(pv, d=>d.slice(0,7), months);
    let cr = ev.filter(x=>x[0].slice(0,7)<months[0]).reduce((a,x)=>a+x[3],0), cp = pv.filter(x=>x[0].slice(0,7)<months[0]).reduce((a,x)=>a+x[3],0);
    const realCum = [], prevCum = []; for (const m of months) { cr+=AM[m].e; cp+=PM[m].e; realCum.push(pct(cr,tot)); prevCum.push(pct(cp,tot)); }
    const hasPrev = pv.length > 0;
    const weeks = []; for (let i=11;i>=0;i--) weeks.push(addD(wk0,-7*i));
    const AW = agg(ev, monday, weeks), PW = agg(pv, monday, weeks);
    const SE = SETORES.map(([st,nm,ks]) => { let dn=0,dk=0,ln=0,lk=0,wK=0,wN=0,mK=0,mN=0; for (const p of base) { const W = wt(p), rs = ks.map(k=>et(p,k).real);
      if (rs.every(isD)) { dn++; dk+=W; const last = rs.slice().sort().pop(); if (last>=wk0) { wK+=W; wN++; } if (last.slice(0,7)===cm) { mK+=W; mN++; } }
      if (ks.some(k => { const e = et(p,k); return !isD(e.real) && isD(e.prev) && e.prev<hoje; })) { ln++; lk+=W; } } return {st,nm,ks,dn,dk,ln,lk,wK,wN,mK,mN}; });
    const gp = new Map(); for (const p of base) { const key = p.programacao || "(sem programação)"; let r = gp.get(key); if (!r) { r = {n:0,kg:0,e:0,ship:0,late:0}; gp.set(key,r); }
      const W = wt(p); r.n++; r.kg+=W; for (const [k] of ST) if (isD(et(p,k).real)) r.e+=W*PESO_ET[k]/100; if (isD(et(p,"expedicao").real)) r.ship+=W;
      if (ST.some(([k]) => { const e = et(p,k); return !isD(e.real) && isD(e.prev) && e.prev<hoje; })) r.late++; }
    let progs = [...gp.entries()].sort((a,b)=>b[1].kg-a[1].kg); const resto = Math.max(0, progs.length-20);
    if (resto) { const r = progs.slice(20).reduce((o,[,x])=>{ for (const k of ["n","kg","e","ship","late"]) o[k]+=x[k]; return o; }, {n:0,kg:0,e:0,ship:0,late:0}); progs = progs.slice(0,20).concat([["Demais "+resto+" programações", r]]); }

    return {hoje,cm,wk0,tot,nP,nU,escopo,S,fis,late,lateK,shipN,shipK,wip,wipK,nIni,nIniK,months,AM,PM,realCum,prevCum,hasPrev,weeks,AW,PW,SE,progs,nProg:gp.size};
  }
  async function pdfRender(PDFLib, m, op) {
    op = op || {};
    const { PDFDocument, StandardFonts, rgb } = PDFLib;
    const {hoje,cm,wk0,tot,nP,nU,escopo,S,fis,late,lateK,shipN,shipK,wip,wipK,nIni,nIniK,months,AM,PM,realCum,prevCum,hasPrev,weeks,AW,PW,SE,progs,nProg} = m;
    const gp = { size: nProg };
    const nf1 = new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1}), nf0 = new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0});
    const nf2 = new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:2});
    const kg = v => tot >= 10000 ? nf2.format(v/1000)+" t" : nf1.format(v)+" kg";
    const pf = v => nf1.format(v)+"%";
    /* ---------- desenho ---------- */
    const doc = await PDFDocument.create();
    doc.setTitle("Dashboard de avanço da produção — " + clean(escopo)); doc.setAuthor("Enigma Serviços"); doc.setCreator("App de Apontamento de Produção");
    const F = await doc.embedFont(StandardFonts.Helvetica), FB = await doc.embedFont(StandardFonts.HelveticaBold);
    let logo = null; if (op.logoPng) { try { logo = await doc.embedPng(op.logoPng); } catch (_) { logo = null; } }
    const W = 841.89, H = 595.28, M = 28;
    const hex = h => rgb(parseInt(h.slice(1,3),16)/255, parseInt(h.slice(3,5),16)/255, parseInt(h.slice(5,7),16)/255);
    const C = { navy:hex("#00007f"), red:hex("#e00000"), ink:hex("#0b0b3c"), mut:hex("#575c7a"), soft:hex("#8a8eab"), line:hex("#dcdeeb"), line2:hex("#eceef6"), bg:hex("#f6f6fb"), track:hex("#e6e8f3"), blue:hex("#3a3ad0"), mid:hex("#6a6ae0"), pale:hex("#d9dbec"), white:rgb(1,1,1), hl:hex("#eef0ff"), prev:hex("#e0464a") };
    let pg;
    const T = (s, x, y, sz, o) => { o = o||{}; const f = o.b ? FB : F; let t = clean(s); const mw = o.max;
      if (mw) while (t.length > 1 && f.widthOfTextAtSize(t, sz) > mw) t = t.slice(0, -2) + "…";
      const w = f.widthOfTextAtSize(t, sz); const xx = o.al === "r" ? x - w : o.al === "c" ? x - w/2 : x;
      pg.drawText(t, { x: xx, y: H - y - sz*0.78, size: sz, font: f, color: o.c || C.ink }); return w; };
    const R = (x, y, w, h, c, o) => { o = o||{}; pg.drawRectangle({ x, y: H - y - h, width: Math.max(0,w), height: Math.max(0,h), color: c, borderColor: o.bc, borderWidth: o.bw || 0 }); };
    const L = (x1, y1, x2, y2, c, t, dash) => pg.drawLine({ start: {x:x1, y:H-y1}, end: {x:x2, y:H-y2}, thickness: t||0.6, color: c, dashArray: dash || undefined });
    const bar = (x, y, w, v, c) => { R(x, y, w, 5, C.track); if (v > 0) R(x, y, w*Math.min(1, v/100), 5, c || C.navy); };
    const gen = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "long", timeStyle: "short" });
    const header = (titulo, sub, n) => {
      pg = doc.addPage([W, H]); R(0, 0, W*0.22, 4, C.red); R(W*0.22, 0, W*0.78, 4, C.navy);
      let x = M; if (logo) { const s = 34/logo.height; pg.drawImage(logo, { x: M, y: H - 18 - 34, width: logo.width*s, height: 34 }); x = M + logo.width*s + 12; }
      T(titulo, x, 18, 18, { b:1, c:C.navy }); T(escopo, x, 40, 9, { c:C.mut, max: 470 });
      T(sub.toUpperCase(), W-M, 18, 9, { b:1, c:C.red, al:"r" }); T("Gerado em " + gen, W-M, 31, 7.5, { c:C.mut, al:"r" }); T("Página " + n + " de 4", W-M, 41, 7.5, { c:C.mut, al:"r" });
      L(M, 58, W-M, 58, C.line, 0.8);
      const ft = "Avanço físico ponderado pelo peso (kg) de cada peça e pelo peso de cada etapa: " + ST.map(([k])=>SHORT[k]+" "+PESO_ET[k]+"%").join(" · ") + ". Atrasada = etapa com data prevista vencida e sem data real. Enigma Serviços LTDA · Apontamento de produção.";
      L(M, H-27, W-M, H-27, C.line, 0.6); { const ws = clean(ft).split(" "); let l1 = ""; while (ws.length && F.widthOfTextAtSize(l1 + ws[0] + " ", 6.2) < W-2*M) l1 += ws.shift() + " ";
        T(l1.trim(), M, H-23, 6.2, { c:C.soft }); T(ws.join(" "), M, H-15, 6.2, { c:C.soft, max: W-2*M }); } };
    const card = (x, y, w, h, titulo, sub) => { R(x, y, w, h, C.white, { bc: C.line, bw: 0.8 }); const tw = T(titulo, x+10, y+9, 10.5, { b:1, c:C.navy }); if (sub) T(sub, x+16+tw, y+11, 7.5, { c:C.mut, max: w-30-tw }); };
    const table = (x, y, cols, rows, o) => { o = o||{}; const rh = o.rh || 14; let yy = y;
      let cx = x; for (const c of cols) { T(c.h.toUpperCase(), c.al==="r" ? cx+c.w-3 : cx+3, yy, 6.4, { b:1, c:C.mut, al: c.al, max: c.w-4 }); cx += c.w; }
      yy += 10; L(x, yy, x + cols.reduce((a,c)=>a+c.w,0), yy, C.navy, 1.1); yy += 2;
      rows.forEach((r, i) => { const tw = cols.reduce((a,c)=>a+c.w,0); if (r._hl) R(x, yy, tw, rh, C.hl); else if (o.zebra && i%2) R(x, yy, tw, rh, C.bg);
        if (r._foot) { R(x, yy, tw, rh, C.hl); L(x, yy, x+tw, yy, C.ink, 1); }
        let cx = x; cols.forEach((c, j) => { const v = r[j]; const ty = yy + (rh-8)/2 + 0.5;
          if (v && v.bar !== undefined) { const bw = c.w - 40; bar(cx+3, yy + rh/2 - 2.5, bw, v.bar, v.c); T(pf(v.bar), cx+c.w-3, ty, 7.6, { b:1, al:"r" }); }
          else if (v && typeof v === "object") { T(v.t, c.al==="r" ? cx+c.w-3 : cx+3, ty - (v.s ? 3 : 0), v.sz || 7.8, { b: v.b, c: v.c, al: c.al, max: c.w-6 }); if (v.s) T(v.s, c.al==="r" ? cx+c.w-3 : cx+3, ty + 5.5, 5.8, { c: C.soft, al: c.al, max: c.w-6 }); }
          else if (v !== undefined && v !== null && v !== "") T(String(v), c.al==="r" ? cx+c.w-3 : cx+3, ty, 7.8, { al: c.al, max: c.w-6, b: j===0 });
          cx += c.w; });
        yy += rh; if (!r._foot) L(x, yy, x+tw, yy, C.line2, 0.5); });
      return yy; };
    const dash = v => ({ t: "—", c: C.pale });

    /* ===== página 1: análise total ===== */
    header("Dashboard de avanço da produção", "Análise total", 1);
    const kp = [[pf(fis),"Avanço físico","ponderado por peso e etapa",1],[nf0.format(nP),"Peças programadas",nU!==nP?nf0.format(nU)+" unidades":"no escopo selecionado"],[kg(tot),"Peso total","programado"],[kg(shipK),"Peso expedido",pf(pct(shipK,tot))+" do total · "+nf0.format(shipN)+" peças"],[nf0.format(wip),"Em produção",kg(wipK)+" em processo"],[nf0.format(late),"Com atraso",kg(lateK)+" · "+pf(pct(lateK,tot))+" do peso",0,1]];
    const kw = (W-2*M-5*8)/6; kp.forEach(([v,l,s,hero,warn], i) => { const x = M + i*(kw+8), y = 68;
      R(x, y, kw, 52, hero ? C.navy : C.white, { bc: hero ? C.navy : C.line, bw: 0.8 }); R(x, y, 3, 52, hero ? hex("#ff3030") : warn && late ? C.red : C.navy);
      T(l.toUpperCase(), x+10, y+8, 6.6, { b:1, c: hero ? hex("#b8bbf0") : C.mut }); T(v, x+10, y+19, 17, { b:1, c: hero ? C.white : warn && late ? C.red : C.ink, max: kw-16 }); T(s, x+10, y+40, 6.6, { c: hero ? hex("#c9ccf4") : C.mut, max: kw-16 }); });
    const lw = 470; card(M, 130, lw, 300, "Avanço por etapa", "peças e peso concluídos (data real)");
    table(M+8, 152, [{h:"Etapa",w:106},{h:"Peças",w:74,al:"r"},{h:"Peso concl.",w:56,al:"r"},{h:"% do peso",w:110},{h:"Saldo",w:54,al:"r"},{h:"Atrasadas",w:54,al:"r"}],
      S.map(x => [{ t:x.n, b:1, s:"peso "+PESO_ET[x.k]+"% · "+(ENC[x.k]?"Enc. "+ENC[x.k]:"Qualidade") }, nf0.format(x.dn)+" / "+nf0.format(nP), kg(x.dk), { bar: pct(x.dk,tot) }, kg(Math.max(0,tot-x.dk)), x.ln ? { t: nf0.format(x.ln)+" pç", c:C.red, b:1 } : dash()]), { rh: 28 });
    const rx = M+lw+10, rw = W-M-rx; card(rx, 130, rw, 300, "Situação do peso", "por estágio da peça");
    { const cx = rx + 78, cy = H - 260, r1 = 54, r2 = 36; const segs = [[shipK,C.navy,"Expedido",shipN],[wipK,C.mid,"Em produção",wip],[nIniK,C.pale,"Não iniciado",nIni]]; let a0 = -Math.PI/2;
      for (const [v,c] of segs) { const a = tot ? v/tot*2*Math.PI : 0; if (a <= 0.0001) continue; const a1 = a0 + Math.min(a, 2*Math.PI-0.0001), big = a > Math.PI ? 1 : 0;
        const p = (rr, t) => [cx + rr*Math.cos(t), cy + rr*Math.sin(t)]; const [x0,y0] = p(r1,a0), [x1,y1] = p(r1,a1), [x2,y2] = p(r2,a1), [x3,y3] = p(r2,a0);
        const path = `M ${x0} ${-y0} A ${r1} ${r1} 0 ${big} 0 ${x1} ${-y1} L ${x2} ${-y2} A ${r2} ${r2} 0 ${big} 1 ${x3} ${-y3} Z`;
        pg.drawSvgPath(path, { x: 0, y: 0, color: c }); a0 = a1; }
      T(pf(fis), cx, 260 - 9, 15, { b:1, c:C.navy, al:"c" }); T("AVANÇO FÍSICO", cx, 260 + 9, 5.8, { b:1, c:C.mut, al:"c" });
      segs.forEach(([v,c,l,n], i) => { const y = 214 + i*30, x = rx + 150; R(x, y+1, 8, 8, c); T(l, x+13, y, 8.5, { b:1 }); T(kg(v), rx+rw-12, y, 9.5, { b:1, al:"r" }); T(nf0.format(n)+" peças · "+pf(pct(v,tot)), x+13, y+12, 6.8, { c:C.mut }); });
      T("Expedido: peça com data real de expedição. Em produção: ao menos uma etapa apontada.", rx+10, 350, 6.6, { c:C.mut, max: rw-20 }); T("Não iniciado: nenhuma etapa apontada.", rx+10, 360, 6.6, { c:C.mut }); }
    card(M, 440, W-2*M, 106, "Destaques", "semana e mês atuais");
    const hlBox = (x, w, lbl, r) => { T(lbl.toUpperCase(), x, 462, 6.6, { b:1, c:C.mut }); T("+"+pf(pct(r.e,tot))+" de avanço físico", x, 474, 12, { b:1, c:C.navy });
      [["corte","cortados"],["solda","soldados"],["pintura","pintados"],["expedicao","expedidos"]].forEach(([k,l], i) => T(kg(r.kg[k]||0)+" "+l+" · "+(r.n[k]||0)+" peças", x + (i%2)*170, 494 + Math.floor(i/2)*14, 7.8)); };
    hlBox(M+12, 360, "Semana atual · "+fd(wk0)+" a "+fd(addD(wk0,6)), AW[wk0]); hlBox(M+12+(W-2*M)/2, 360, "Mês atual · "+mLab(cm), AM[cm]);

    /* ===== página 2: setor e programação ===== */
    header("Análise por setor e programação", "Setores e programações", 2);
    card(M, 68, W-2*M, 150, "Por setor", "encarregado responsável · peça concluída no setor = todas as etapas do setor com data real");
    table(M+8, 90, [{h:"Setor",w:150},{h:"Encarregado",w:90},{h:"Peças concluídas",w:90,al:"r"},{h:"% do peso",w:150},{h:"Saldo",w:80,al:"r"},{h:"Atrasadas",w:85,al:"r"},{h:"Semana atual",w:70,al:"r"},{h:"Mês atual",w:63,al:"r"}],
      SE.map(x => [{ t:x.st, b:1, s:x.ks.map(k=>SHORT[k]).join(" + ") }, { t:x.nm, b:1 }, nf0.format(x.dn)+" / "+nf0.format(nP), { bar: pct(x.dk,tot), c: C.blue }, { t: kg(Math.max(0,tot-x.dk)), s: nf0.format(nP-x.dn)+" pç" }, x.ln ? { t: nf0.format(x.ln)+" pç · "+kg(x.lk), c:C.red, b:1 } : dash(), x.wN ? { t: kg(x.wK), s: x.wN+" pç" } : dash(), x.mN ? { t: kg(x.mK), s: x.mN+" pç" } : dash()]), { rh: 22 });
    card(M, 228, W-2*M, 330, "Por programação", gp.size+" programações · ordenadas por peso");
    table(M+8, 250, [{h:"Programação",w:200},{h:"Peças",w:70,al:"r"},{h:"Peso",w:90,al:"r"},{h:"Peso concluído (físico)",w:110,al:"r"},{h:"Avanço físico",w:160},{h:"Expedido",w:80,al:"r"},{h:"Atrasadas",w:58,al:"r"}],
      progs.map(([k,r]) => [k, nf0.format(r.n), kg(r.kg), kg(r.e), { bar: pct(r.e,r.kg) }, pf(pct(r.ship,r.kg)), r.late ? { t: nf0.format(r.late), c:C.red, b:1 } : dash()]), { rh: 13.5, zebra: 1 });

    /* ===== página 3: mensal ===== */
    header("Análise mensal", "Evolução mês a mês", 3);
    const hlRow = (lbl, r) => { const cw = (W-2*M-4*8)/5; const it = [["corte","cortados"],["solda","soldados"],["pintura","pintados"],["expedicao","expedidos"]];
      R(M, 66, cw, 40, C.navy); T(lbl.toUpperCase(), M+10, 72, 6.4, { b:1, c:hex("#c9ccf4") }); T("+"+pf(pct(r.e,tot)), M+10, 84, 15, { b:1, c:C.white }); T("avanço físico", M+75, 89, 6.8, { c:hex("#c9ccf4") });
      it.forEach(([k,l], i) => { const x = M + (i+1)*(cw+8); R(x, 66, cw, 40, C.bg, { bc: C.line, bw: 0.6 }); T(SHORT[k].toUpperCase(), x+10, 72, 6.4, { b:1, c:C.mut }); T(kg(r.kg[k]||0), x+10, 84, 13, { b:1 }); T((r.n[k]||0)+" peças "+l, x+10, 98, 6.6, { c:C.mut }); }); };
    hlRow("Mês atual · "+mLab(cm), AM[cm]);
    /* curva S */
    const cw1 = 430; card(M, 114, cw1, 172, "Curva de avanço físico acumulado", hasPrev ? "real × previsto" : "real");
    { const x0 = M+38, y0 = 140, w = cw1-110, h = 124, n = months.length, X = i => x0 + (n<2 ? w/2 : i*w/(n-1)), Y = v => y0 + h - Math.min(100,v)/100*h;
      for (const v of [0,25,50,75,100]) { L(x0, Y(v), x0+w, Y(v), v ? C.line2 : C.soft, v ? 0.5 : 0.8); T(v+"%", x0-5, Y(v)-3.5, 6.5, { c:C.mut, al:"r" }); }
      months.forEach((m,i) => { if (i%2===0 || i===n-1) T(mLab(m), X(i), y0+h+5, 6.2, { c:C.mut, al:"c" }); });
      const curves = [[realCum.map((v,i)=>months[i]<=cm?v:null), C.blue, "Real", null]].concat(hasPrev ? [[prevCum, C.prev, "Previsto", [3,3]]] : []);
      for (const [vals, c, nm, dsh] of curves) { let last = null; vals.forEach((v,i) => { if (v==null) return; if (last) L(last[0], last[1], X(i), Y(v), c, 1.6, dsh); last = [X(i), Y(v), v]; pg.drawCircle({ x: X(i), y: H - Y(v), size: 2.4, color: dsh ? C.white : c, borderColor: c, borderWidth: 1 }); });
        if (last) T(nm+" "+pf(last[2]), last[0]+6, last[1]-4 + (nm==="Previsto" ? -6 : 4), 7, { b:1, c:C.ink }); } }
    const bx = M+cw1+10, bw2 = W-M-bx; card(bx, 114, bw2, 172, "Avanço físico no mês", "% do peso total");
    const barChart = (x0, y0, w, h, labs, vals, curIdx) => { const top = niceMax(Math.max(0.1,...vals)), n = vals.length, sw = w/n, bw = Math.min(22, sw*0.6), mx = vals.indexOf(Math.max(...vals));
      for (let k=0;k<=4;k++) { const v = top*k/4, yy = y0 + h - v/top*h; L(x0, yy, x0+w, yy, k ? C.line2 : C.soft, k ? 0.5 : 0.8); T(pf(Math.round(v*10)/10), x0-5, yy-3.5, 6.3, { c:C.mut, al:"r" }); }
      vals.forEach((v,i) => { const cx = x0 + (i+.5)*sw, hh = v/top*h; if (v>0) R(cx-bw/2, y0+h-hh, bw, hh, i===curIdx ? C.navy : C.blue);
        if (v>0 && (i===mx || i===curIdx)) T(pf(Math.round(v*10)/10), cx, y0+h-hh-10, 6.8, { b:1, al:"c" });
        if (n<=12 || i%2===0) T(labs[i], cx, y0+h+5, 6, { c:C.mut, al:"c" }); }); };
    barChart(bx+40, 146, bw2-52, 118, months.map(mLab), months.map(m=>pct(AM[m].e,tot)), months.length-1);
    const perTable = (y, keys, lab, A, P, curKey, rh) => { const sm = {e:0,kg:{},n:{}};
      const rows = keys.map(k => { const r = A[k]; sm.e += r.e; for (const [s] of ST) { sm.kg[s]=(sm.kg[s]||0)+(r.kg[s]||0); sm.n[s]=(sm.n[s]||0)+(r.n[s]||0); }
        const row = [{ t: lab(k) + (k===curKey ? "  • atual" : ""), b:1, c: k===curKey ? C.red : C.ink }].concat(ST.map(([s]) => r.kg[s] ? { t: kg(r.kg[s]), s: r.n[s]+" pç" } : dash())).concat([{ t: pf(pct(r.e,tot)), b:1, c:C.navy, s: hasPrev ? "prev. "+pf(pct(P[k].e,tot)) : "" }]); if (k===curKey) row._hl = 1; return row; });
      const foot = [{ t:"Total do período", b:1 }].concat(ST.map(([s]) => sm.kg[s] ? { t: kg(sm.kg[s]), s: sm.n[s]+" pç", b:1 } : dash())).concat([{ t: pf(pct(sm.e,tot)), b:1, c:C.navy }]); foot._foot = 1;
      const cw = (W-2*M-16-80-72)/9;
      return table(M+8, y, [{h:"Período",w:80}].concat(ST.map(([s]) => ({ h: SHORT[s], w: cw, al:"r" }))).concat([{h:"Avanço físico",w:72,al:"r"}]), rows.concat([foot]), { rh }); };
    card(M, 294, W-2*M, 262, "Produção mensal por etapa", "peso concluído no mês e nº de peças · últimos 12 meses");
    perTable(316, months, mLab, AM, PM, cm, 16.4);

    /* ===== página 4: semanal ===== */
    header("Análise semanal", "Últimas 12 semanas (segunda a domingo)", 4);
    hlRow("Semana atual · "+fd(wk0)+" a "+fd(addD(wk0,6)), AW[wk0]);
    card(M, 114, W-2*M, 150, "Avanço físico por semana", "% do peso total");
    barChart(M+46, 144, W-2*M-60, 100, weeks.map(fd), weeks.map(w=>pct(AW[w].e,tot)), weeks.length-1);
    card(M, 272, W-2*M, 284, "Produção semanal por etapa", "peso concluído na semana e nº de peças");
    perTable(294, weeks, w => fd(w)+"–"+fd(addD(w,6)), AW, PW, wk0, 17.6);

    return await doc.save();
  }
  const biPdf = (PDFLib, pecas, op) => pdfRender(PDFLib, pdfModel(pecas, op), op);
  if (typeof module !== "undefined" && module.exports) module.exports = { biPdf, pdfModel, pdfRender };
  root.biPdf = biPdf; root.pdfModel = pdfModel; root.pdfRender = pdfRender;
})(typeof globalThis !== "undefined" ? globalThis : this);
