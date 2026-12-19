export const BRAND_CSS = `
:root{--black:#080808;--bg-card:#141210;--fg:#f0ebe0;--fg-mid:#c8bfaa;--fg-muted:#8a7f6e;--gold:#c29418;--gold-m:#f59e0b;--green:#5a9e6e;--border:#2a2520;color-scheme:dark}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--black);color:var(--fg);font-family:'Inter',system-ui,sans-serif}
.wrap{max-width:1100px;margin:0 auto;padding:0 max(16px,1rem)}
.hero{background:linear-gradient(180deg,#1a1510 0%,var(--black) 100%);border-bottom:1px solid var(--border);padding:3rem 0 2rem}
.hero .wrap{padding-top:2rem}
.hero h1{font-size:clamp(1.8rem,5vw,2.8rem);font-weight:300;letter-spacing:.01em;text-wrap:balance}
.bc{font-size:.8rem;color:var(--fg-muted);margin-bottom:1rem}.bc a{color:var(--gold);text-decoration:none}
.lead{color:var(--fg-mid);margin-top:.75rem;max-width:62ch;line-height:1.6}
.sbar{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:1.5rem}
.sbar input,.sbar select{background:#111;border:1px solid var(--border);color:var(--fg);padding:.6rem .8rem;font-size:.95rem;min-width:0}
.sbar input{flex:1 1 16rem}
.sbar button{background:var(--gold);color:#000;border:0;padding:.6rem 1.1rem;font-weight:600;cursor:pointer}
.grid{display:grid;gap:1rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));padding:2rem 0}
.card{background:var(--bg-card);border:1px solid var(--border);border-radius:10px;padding:1.1rem;min-width:0}
.card a.t{color:var(--fg);text-decoration:none;font-size:1.1rem}.card a.t:hover{color:var(--gold-m)}
.tag{display:inline-block;font-size:.7rem;letter-spacing:.06em;text-transform:uppercase;color:var(--gold-m);border:1px solid rgba(194,148,24,.35);padding:.1rem .45rem;margin-top:.4rem}
.muted{color:var(--fg-muted);font-size:.85rem;margin-top:.5rem;line-height:1.5}
.sec{padding:2rem 0}.sec h2{font-size:.78rem;letter-spacing:.14em;text-transform:uppercase;color:var(--gold);margin-bottom:1rem;font-weight:500}
.row{border-top:1px solid var(--border);padding:1rem 0;display:flex;flex-wrap:wrap;gap:.4rem 1.5rem;justify-content:space-between}
.row a{color:var(--fg);text-decoration:none;font-size:1.05rem}.row a:hover{color:var(--gold-m)}
.lvl{font-size:.78rem;color:var(--green)}
.ext a{color:var(--gold-m);text-decoration:none;margin-right:1rem;font-size:.9rem}
.ph{height:180px;display:flex;align-items:center;justify-content:center;background:#0d0c09;border:1px dashed var(--border);border-radius:6px;color:var(--gold);font-size:3rem;font-weight:300}
.ext a,.gl{color:var(--gold-m);text-decoration:none;margin-right:1rem;font-size:.9rem}
.gl{background:none;border:0;padding:0;font-family:inherit;cursor:pointer}.gl:hover{text-decoration:underline}
.gate-back{position:fixed;inset:0;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:1rem;z-index:100}
.gate-box{background:#14110d;border:1px solid var(--border);border-radius:12px;padding:1.5rem;max-width:26rem;width:100%;display:flex;flex-direction:column;gap:.8rem}
.gate-box h3{font-weight:400;font-size:1.25rem}.gate-box p{color:var(--fg-mid);font-size:.9rem;line-height:1.5}
.gate-box input[type=email]{background:#0b0a08;border:1px solid var(--border);color:var(--fg);padding:.7rem .8rem;font-size:1rem;width:100%}
.gate-chk{display:flex;gap:.5rem;align-items:flex-start;font-size:.85rem;color:var(--fg-mid)}
.gate-row{display:flex;gap:.75rem;align-items:center}.gate-go{background:var(--gold);color:#000;border:0;padding:.65rem 1.2rem;font-weight:600;cursor:pointer}.gate-go:disabled{opacity:.5}
.gate-no{background:none;border:0;color:var(--fg-muted);cursor:pointer}.gate-err{color:#e07070!important}.gate-fine{font-size:.75rem!important;color:var(--fg-muted)!important}.gate-fine a{color:var(--gold-m)}
.gate-toast{position:fixed;bottom:1.25rem;left:50%;transform:translateX(-50%);background:#1c2a1f;border:1px solid var(--green);color:var(--fg);padding:.7rem 1.1rem;border-radius:8px;z-index:100;font-size:.9rem}
.claim-box{margin-top:2rem;background:linear-gradient(135deg,#13100b 0%,#0d0c09 100%);border:1px solid rgba(194,148,24,.25);border-radius:12px;padding:1.1rem 1rem;display:flex;flex-direction:column;gap:.6rem;max-width:30rem}
.claim-eye{font-size:.7rem;letter-spacing:.12em;text-transform:uppercase;color:var(--gold);font-weight:600}
.claim-body{font-size:.85rem;color:var(--fg-muted);line-height:1.5}
.btn-claim{display:inline-flex;padding:.55rem 1rem;border-radius:8px;background:var(--gold);color:#000;font-weight:700;text-decoration:none;font-size:.8rem;align-self:flex-start}
.btn-claim:hover{opacity:.88}
.empty{color:var(--fg-muted);padding:3rem 0}
`
export const TYPE_ES: Record<string, string> = {
  single_palenque: "Un solo palenque",
  multi_village_bottler: "Embotella de varios palenques",
  house: "Marca de ensamble",
}
export const TYPE_LEAD: Record<string, string> = {
  single_palenque: "Esta marca se elabora en un solo palenque.",
  multi_village_bottler: "Esta marca selecciona mezcal de varios palenques y maestros. Aquí se muestra el palenque detrás de cada expresión.",
  house: "Marca de ensamble de la casa.",
}
export const LEVEL_ES: Record<string, string> = {
  site: "✓ Visto en su sitio web",
  producer: "✓ Confirmado con el productor",
  certificate: "✓ Con certificado",
}
export const safeUrl = (u: string | null | undefined) => (u && /^https?:\/\//i.test(u) ? u : null)
