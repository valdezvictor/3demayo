'use client'

import { useState, useEffect } from 'react'

import { useLang } from '../components/LangContext'

export default function GuardianesPage() {
  const { t } = useLang()
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        :root {
          --bg: #0e0d0b; --bg-raised: #161410; --bg-card: #1c1a16;
          --border: #2e2b24; --border-soft: #232017;
          --fg: #e8e2d6; --fg-muted: #9a9080; --fg-dim: #5a5448;
          --green: #4a7c59; --green-light: #6aad7e; --green-dim: #2a4a35;
          --amber: #c8873a; --amber-light: #e8a85a; --amber-dim: #5a3a14;
          --display: 'Playfair Display', Georgia, serif;
          --body: 'DM Sans', system-ui, sans-serif;
        }
        @media (prefers-color-scheme: light) {
          :root:not([data-theme="dark"]) {
            --bg: #faf9f6; --bg-raised: #f2f0ea; --bg-card: #ffffff;
            --border: #d8d4c8; --border-soft: #e8e4d8;
            --fg: #1a1810; --fg-muted: #5a5448; --fg-dim: #9a9080;
            --green: #3a6b48; --green-light: #2d5438; --green-dim: #d8ead0;
            --amber: #9a5a0a; --amber-light: #7a4208; --amber-dim: #faecd8;
          }
        }
        :root[data-theme="light"] {
          --bg: #faf9f6; --bg-raised: #f2f0ea; --bg-card: #ffffff;
          --border: #d8d4c8; --border-soft: #e8e4d8;
          --fg: #1a1810; --fg-muted: #5a5448; --fg-dim: #9a9080;
          --green: #3a6b48; --green-light: #2d5438; --green-dim: #d8ead0;
          --amber: #9a5a0a; --amber-light: #7a4208; --amber-dim: #faecd8;
        }
        :root[data-theme="dark"] {
          --bg: #0e0d0b; --bg-raised: #161410; --bg-card: #1c1a16;
          --border: #2e2b24; --border-soft: #232017;
          --fg: #e8e2d6; --fg-muted: #9a9080; --fg-dim: #5a5448;
          --green: #4a7c59; --green-light: #6aad7e; --green-dim: #2a4a35;
          --amber: #c8873a; --amber-light: #e8a85a; --amber-dim: #5a3a14;
        }
        .g-wrap * { box-sizing: border-box; margin: 0; padding: 0; }
        .g-wrap {
          background: var(--bg); color: var(--fg); font-family: var(--body);
          font-size: 17px; line-height: 1.7; min-height: 100vh;
          padding: 0 max(16px, env(safe-area-inset-left, 0px));
          -webkit-font-smoothing: antialiased;
        }
        .g-topbar {
          display: flex; align-items: center; justify-content: space-between;
          padding: 18px 0; border-bottom: 1px solid var(--border-soft);
          max-width: 1100px; margin: 0 auto;
        }
        .g-brand { font-family: var(--display); font-size: 1.1rem; font-weight: 900;
          color: var(--amber); letter-spacing: .05em; text-decoration: none; }
        .g-breadcrumb { font-size: .72rem; color: var(--fg-muted); letter-spacing: .04em;
          text-transform: uppercase; display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
        .g-breadcrumb span { color: var(--fg-dim); }
        .g-hero {
          max-width: 1100px; margin: 0 auto; padding: 60px 0 0;
          display: grid; grid-template-columns: 1fr 1fr; gap: 48px; align-items: center;
        }
        .g-hero-eyebrow { font-size: .7rem; letter-spacing: .15em; text-transform: uppercase;
          color: var(--green-light); margin-bottom: 20px; }
        .g-hero-headline {
          font-family: var(--display); font-size: clamp(2rem, 4vw, 3.4rem); font-weight: 900;
          line-height: 1.1; color: var(--fg); margin-bottom: 24px;
        }
        .g-hero-headline em { font-style: italic; color: var(--amber); }
        .g-hero-sub { font-size: 1.05rem; color: var(--fg-muted); line-height: 1.65; max-width: 540px; }
        .g-hero-meta {
          display: flex; gap: 20px; margin-top: 32px; padding-top: 24px;
          border-top: 1px solid var(--border-soft); font-size: .75rem;
          letter-spacing: .05em; text-transform: uppercase; color: var(--fg-dim); flex-wrap: wrap;
        }
        .g-hero-meta strong { color: var(--fg-muted); font-weight: 500; }
        .g-divider { background: var(--border-soft); height: 1px; margin: 56px 0; }
        .g-divider-thick {
          height: 3px; margin: 56px 0;
          background: linear-gradient(90deg, var(--green-dim), var(--amber-dim), var(--green-dim));
        }
        .g-article { max-width: 720px; margin: 0 auto; padding: 0 0 80px; }
        .g-section-label {
          font-size: .68rem; letter-spacing: .18em; text-transform: uppercase;
          color: var(--green-light); margin-bottom: 16px; display: flex; align-items: center; gap: 10px;
        }
        .g-section-label::after { content: ''; flex: 1; height: 1px; background: var(--border); max-width: 60px; }
        .g-h2 {
          font-family: var(--display); font-size: clamp(1.5rem, 3vw, 2.2rem); font-weight: 700;
          line-height: 1.2; color: var(--fg); margin-bottom: 24px;
        }
        .g-h2 em { font-style: italic; color: var(--amber); }
        .g-p { color: var(--fg-muted); margin-bottom: 20px; font-size: 1rem; line-height: 1.75; }
        .g-p strong { color: var(--fg); font-weight: 500; }
        .g-p em { font-style: italic; color: var(--fg); }
        .g-pull-quote {
          border-left: 3px solid var(--amber); padding: 20px 0 20px 28px; margin: 36px 0;
          background: linear-gradient(90deg, rgba(200,135,58,.06) 0%, transparent 100%);
        }
        .g-pull-quote blockquote {
          font-family: var(--display); font-size: 1.25rem; font-style: italic;
          line-height: 1.5; color: var(--fg); margin-bottom: 10px;
        }
        .g-pull-quote cite { font-size: .75rem; text-transform: uppercase; letter-spacing: .1em; color: var(--amber); font-style: normal; }
        .g-profile-card {
          background: var(--bg-card); border: 1px solid var(--border); border-radius: 4px;
          padding: 36px; margin: 44px 0; position: relative;
        }
        .g-profile-card::before {
          content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px;
          background: linear-gradient(90deg, var(--green), var(--amber));
        }
        .g-profile-header { display: flex; align-items: flex-start; gap: 20px; margin-bottom: 28px; flex-wrap: wrap; }
        .g-monogram {
          width: 56px; height: 56px; border-radius: 50%; background: var(--green-dim);
          border: 1px solid var(--green); display: flex; align-items: center; justify-content: center;
          font-family: var(--display); font-size: 1.3rem; font-weight: 700; color: var(--green-light); flex-shrink: 0;
        }
        .g-profile-name { font-family: var(--display); font-size: 1.35rem; font-weight: 700; color: var(--fg); line-height: 1.2; margin-bottom: 4px; }
        .g-profile-brand { font-size: .8rem; text-transform: uppercase; letter-spacing: .1em; color: var(--amber); }
        .g-profile-theme { font-size: .72rem; text-transform: uppercase; letter-spacing: .1em; color: var(--fg-dim); margin-top: 2px; }
        .g-facts { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 28px; }
        .g-fact { background: var(--bg-raised); border: 1px solid var(--border-soft); border-radius: 3px; padding: 14px 16px; }
        .g-fact-label { font-size: .65rem; text-transform: uppercase; letter-spacing: .12em; color: var(--fg-dim); margin-bottom: 5px; }
        .g-fact-val { font-size: .88rem; color: var(--fg-muted); line-height: 1.4; }
        .g-fact-val strong { color: var(--fg); font-weight: 500; }
        .g-variety-tags { display: flex; flex-wrap: wrap; gap: 7px; margin: 12px 0 20px; }
        .g-variety-tag {
          background: var(--green-dim); border: 1px solid var(--green); border-radius: 3px;
          padding: 4px 10px; font-size: .72rem; color: var(--green-light); letter-spacing: .04em;
        }
        .g-award-badge {
          display: inline-flex; align-items: center; gap: 6px; background: var(--amber-dim);
          border: 1px solid var(--amber); border-radius: 20px; padding: 5px 12px;
          font-size: .72rem; letter-spacing: .05em; color: var(--amber-light); text-transform: uppercase; margin-bottom: 20px;
        }
        .g-table-wrap { overflow-x: auto; margin: 36px 0; }
        .g-table { width: 100%; border-collapse: collapse; font-size: .88rem; min-width: 560px; }
        .g-table th {
          text-align: left; padding: 10px 16px; font-size: .65rem; text-transform: uppercase;
          letter-spacing: .12em; color: var(--fg-dim); border-bottom: 1px solid var(--border); font-weight: 500;
        }
        .g-table td { padding: 14px 16px; border-bottom: 1px solid var(--border-soft); color: var(--fg-muted); vertical-align: top; line-height: 1.45; }
        .g-table tr:last-child td { border-bottom: none; }
        .g-table tr:hover td { background: var(--bg-raised); }
        .g-local-name { font-weight: 500; color: var(--fg); }
        .g-sci-name { font-style: italic; font-size: .82rem; display: block; color: var(--fg-dim); margin-top: 2px; }
        .g-mat-pill {
          display: inline-block; border-radius: 20px; padding: 2px 10px; font-size: .75rem; white-space: nowrap;
          background: var(--green-dim); border: 1px solid var(--green); color: var(--green-light);
        }
        .g-mat-pill.fast { background: var(--amber-dim); border-color: var(--amber); color: var(--amber-light); }
        .g-footer-cta {
          background: var(--bg-raised); border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);
          padding: 40px 0; margin: 60px 0 0;
        }
        .g-footer-inner { max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
        .g-cta-links { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; }
        .g-cta-link {
          display: inline-flex; align-items: center; gap: 8px; font-size: .85rem; font-weight: 500;
          text-decoration: none; padding: 10px 20px; border-radius: 3px;
        }
        .g-cta-link.primary { background: var(--green); color: #fff; }
        .g-cta-link.secondary { border: 1px solid var(--border); color: var(--fg-muted); }
        .g-editorial { font-size: .75rem; color: var(--fg-dim); font-style: italic; padding-top: 16px; border-top: 1px solid var(--border-soft); }
        @media (max-width: 700px) {
          .g-hero { grid-template-columns: 1fr; padding: 36px 0 0; }
          .g-hero-visual { display: none; }
          .g-facts { grid-template-columns: 1fr; }
          .g-profile-card { padding: 24px; }
        }
      ` }} />

      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400;1,700&family=DM+Sans:wght@300;400;500&display=swap" />

      <div className="g-wrap">
        <nav>
          <div className="g-topbar">
            <a className="g-brand" href="/">3demayo.com</a>
            <div className="g-breadcrumb">
              <span>{t("Inicio", "Home")}</span> › <span>Regiones</span> › <span>Puebla</span> ›
              <strong style={{ color: 'var(--fg-muted)' }}>Tehuacán</strong>
            </div>
          </div>
        </nav>

        <header>
          <div className="g-hero">
            <div>
              <p className="g-hero-eyebrow">{t("Cobertura de campo — Tehuacán, Puebla · Noviembre 2026", "Field Coverage — Tehuacán, Puebla · November 2026")}</p>
              <h1 className="g-hero-headline">{t("Los ", "The ")}<em>{t("Guardianes", "Guardians")}</em>{t(" del Maguey Silvestre: Territorio, Tiempo y Resistencia en Tehuacán", " of Wild Maguey: Territory, Time and Resistance in Tehuacán")}</h1>
              <p className="g-hero-sub">{t("La lucha ecológica entre los monocultivos industriales de Espadín y el patrimonio multi-generacional de agave silvestre del sur de Puebla.", "The ecological struggle between industrial Espadín monocultures and the multi-generational wild agave heritage of southern Puebla.")}</p>
              <div className="g-hero-meta">
                <span><strong>{t("Región", "Region")}:</strong> Tehuacán-Cuicatlán, Puebla</span>
                <span><strong>{t("Cobertura", "Coverage")}:</strong> 3demayo.com / {t("Exclusiva", "Exclusive")}</span>
                <span><strong>{t("Producción", "Production")}:</strong> {t("Artesanal", "Artisanal")} &amp; {t("Ancestral", "Ancestral")}</span>
              </div>
            </div>
            <div className="g-hero-visual" aria-hidden="true">
              <svg viewBox="0 0 400 480" width="400" height="480" xmlns="http://www.w3.org/2000/svg">
                <polygon points="40,440 90,370 160,390 230,355 300,375 370,340 390,440" fill="#1a1710" stroke="#2e2b22" strokeWidth="1.5" />
                <circle cx="200" cy="345" r="22" fill="#1c2a1f" stroke="#3a5e45" strokeWidth="1.5" />
                <path d="M200,345 Q140,310 80,340 Q100,320 120,315 Q160,330 200,345Z" fill="#2d5a3e" stroke="#4a7c59" strokeWidth="1.2" opacity=".9" />
                <path d="M200,345 Q260,310 320,340 Q300,320 280,315 Q240,330 200,345Z" fill="#2d5a3e" stroke="#4a7c59" strokeWidth="1.2" opacity=".9" />
                <path d="M200,345 Q175,270 155,210 Q172,230 180,250 Q190,300 200,345Z" fill="#345f42" stroke="#4a7c59" strokeWidth="1.2" />
                <path d="M200,345 Q225,270 245,210 Q228,230 220,250 Q210,300 200,345Z" fill="#345f42" stroke="#4a7c59" strokeWidth="1.2" />
                <line x1="200" y1="330" x2="200" y2="60" stroke="#4a7c59" strokeWidth="3" />
                <circle cx="200" cy="62" r="5" fill="#c8873a" />
              </svg>
            </div>
          </div>
        </header>

        <div className="g-divider-thick" />

        <main className="g-article">

          <section>
            <p className="g-section-label">{t("Sección I", "Section I")}</p>
            <h2 className="g-h2">{t("El Dilema Ecológico: ", "The Ecological Dilemma: ")}<em>{t("Ocho Años contra Cincuenta", "Eight Years Against Fifty")}</em></h2>

            <p className="g-p">{t("Hay un reloj que corre bajo las laderas áridas de la Reserva de la Biósfera Tehuacán-Cuicatlán. No mide años sino generaciones — la paciencia geológica necesaria para llevar a un Agave marmorata silvestre desde la germinación hasta la madurez completa.", "There is a clock running beneath the arid slopes of the Tehuacán-Cuicatlán Biosphere Reserve. It measures not years but generations — the geological patience required to carry a wild Agave marmorata from germination to full maturity.")}</p>

            <p className="g-p">{t("Frente a esta escala de tiempo antigua, la industria moderna del mezcal introdujo otro reloj. Agave angustifolia — Espadín — madura en siete a ocho años. Se propaga a través de hijuelos clonales que pueden replantarse en masa para cubrir laderas enteras.", "Against this ancient timescale, the modern mezcal industry introduced another clock. Agave angustifolia — Espadín — matures in seven to eight years. It propagates through clonal hijuelos that can be mass-replanted to cover entire hillsides.")}</p>

            <p className="g-p">{t("Los murciélagos nectarívoros son los polinizadores primarios del agave silvestre. Siguen los quiotes florecidos que las plantas silvestres elevan hacia el cielo al alcanzar la madurez. Cuando la presión comercial lleva a los productores a cosechar agaves silvestres antes de que florezcan, los murciélagos pierden su corredor. El ciclo de reproducción por semilla colapsa.", "Nectarivorous bats are the primary pollinators of wild agave. They follow the flowering quiotes that wild plants raise toward the sky upon reaching maturity. When commercial pressure drives producers to harvest wild agaves before they flower, the bats lose their corridor. The seed-reproduction cycle collapses.")}</p>

            <p className="g-p">{t("Esta es la crisis que los maestros mezcaleros de Tehuacán están viviendo. No es abstracta. Es la historia de cada planta silvestre en la ladera encima de sus palenques.", "This is the crisis the maestros mezcaleros of Tehuacán are living. It is not abstract. It is the story of each wild plant on the hillside above their palenques.")}</p>
          </section>

          <div className="g-divider" />

          <section>
            <p className="g-section-label">{t("Perfil — I", "Profile — I")}</p>

            <div className="g-profile-card">
              <div className="g-profile-header">
                <div className="g-monogram">J</div>
                <div>
                  <a href="/palenques/palenque-el-original" className="g-profile-name" style={{color:"inherit",textDecoration:"none",borderBottom:"1px solid var(--amber)",paddingBottom:"1px"}}>Maestro Jaime</a>
                  <div className="g-profile-brand">Palenque El Original</div>
                  <div className="g-profile-theme">{t("Artesanía Ancestral & Custodia de la Biósfera", "Ancestral Craft & Biosphere Stewardship")}</div>
                </div>
              </div>

              <div className="g-facts">
                <div className="g-fact">
                  <div className="g-fact-label">{t("Ubicación", "Location")}</div>
                  <div className="g-fact-val"><strong>Tehuacán / Zapotitlán</strong><br />{t("Corredor de la Reserva de la Biósfera Tehuacán-Cuicatlán, Puebla", "Tehuacán-Cuicatlán Biosphere Reserve Corridor, Puebla")}</div>
                </div>
                <div className="g-fact">
                  <div className="g-fact-label">{t("Método de Cocción", "Cooking Method")}</div>
                  <div className="g-fact-val"><strong>{t("Hornos cónicos de piedra", "Conical stone ovens")}</strong><br />{t("Hornos subterráneos cónicos, mezquite y encino", "Conical underground ovens, mesquite and oak")}</div>
                </div>
                <div className="g-fact">
                  <div className="g-fact-label">{t("Fermentación", "Fermentation")}</div>
                  <div className="g-fact-val"><strong>{t("Fermentación abierta natural", "Natural open fermentation")}</strong><br />{t("Levaduras silvestres ambientales", "Wild ambient yeasts")}</div>
                </div>
                <div className="g-fact">
                  <div className="g-fact-label">{t("Destilación", "Distillation")}</div>
                  <div className="g-fact-val"><strong>{t("Alambique de cobre", "Copper still")}</strong><br />{t("Lotes pequeños, destilación tradicional híbrida", "Small batches, hybrid traditional distillation")}</div>
                </div>
              </div>

              <p className="g-section-label" style={{ marginTop: 0, marginBottom: '10px' }}>{t("Variedades silvestres trabajadas", "Wild varieties worked")}</p>
              <div className="g-variety-tags">
                <span className="g-variety-tag">Papalometl (A. potatorum)</span>
                <span className="g-variety-tag">Tepeztate (A. marmorata)</span>
                <span className="g-variety-tag">Pichomel</span>
                <span className="g-variety-tag">A. salmiana</span>
                <span className="g-variety-tag">A. americana vars.</span>
              </div>

              <p className="g-p">{t("En las sombras del cañón bajo los badlands de Zapotitlán Salinas, Palenque El Original opera en una escala temporal que la industria de los destilados modernos ha abandonado. La operación del Maestro Jaime es multigeneracional en el sentido más verdadero — no una afirmación de marketing sino una herencia vivida de conocimiento botánico transmitida entre padres e hijos durante décadas.", "In the canyon shadows beneath the Zapotitlán Salinas badlands, Palenque El Original operates on a timescale that the modern spirits industry has largely abandoned. Maestro Jaime's operation is multigenerational in the truest sense — not a marketing claim but a lived inheritance of botanical knowledge passed between parents and children over decades.")}</p>

              <div className="g-pull-quote">
                <blockquote>{t("\"El maguey silvestre no trabaja para nosotros. Nosotros trabajamos para él. El día que lo olvidemos, se acaba todo lo que somos como palenque.\"", "\"The wild maguey doesn't work for us. We work for it. The day we forget that, everything we are as a palenque ends.\"")}</blockquote>
                <cite>— Maestro Jaime, Palenque El Original · Tehuacán, Puebla</cite>
              </div>
            </div>
          </section>

          <section>
            <p className="g-section-label">{t("Perfil — II", "Profile — II")}</p>

            <div className="g-profile-card">
              <div className="g-profile-header">
                <div className="g-monogram" style={{ background: 'var(--amber-dim)', borderColor: 'var(--amber)', color: 'var(--amber-light)' }}>JA</div>
                <div>
                  <a href="/palenques/mezcal-santo-chin-ga-dazo" className="g-profile-name" style={{color:"inherit",textDecoration:"none",borderBottom:"1px solid var(--amber)",paddingBottom:"1px"}}>Jorge Armando Rojas González</a>
                  <div className="g-profile-brand">Mezcal Santo Chin-ga Dazo</div>
                  <div className="g-profile-theme">{t("Propiedad Ejidal, Resiliencia Comunitaria & Defensa Genética", "Ejido Land, Community Resilience & Genetic Defense")}</div>
                </div>
              </div>

              <div className="g-award-badge">
                <span>●</span>
                {t("Medalla de Plata — Concurso Nacional de Marcas de Mezcal", "Silver Medal — National Mezcal Brand Competition")}
              </div>

              <div className="g-facts">
                <div className="g-fact">
                  <div className="g-fact-label">{t("Ubicación", "Location")}</div>
                  <div className="g-fact-val"><strong>San Vicente Ferrer</strong><br />{t("Municipio de Tehuacán, Puebla", "Municipality of Tehuacán, Puebla")}</div>
                </div>
                <div className="g-fact">
                  <div className="g-fact-label">{t("Modelo Operativo", "Operating Model")}</div>
                  <div className="g-fact-val"><strong>{t("Ejido colectivo", "Collective ejido")}</strong><br />{t("Cooperativa de 7 marcas — infraestructura comunal", "7-brand cooperative — communal infrastructure")}</div>
                </div>
                <div className="g-fact">
                  <div className="g-fact-label">{t("Reconocimiento Regional", "Regional Recognition")}</div>
                  <div className="g-fact-val"><strong>{t("Organizador principal", "Lead organizer")}</strong><br />FescalTH — {t("Festival del Mezcal de Tehuacán", "Tehuacán Mezcal Festival")}</div>
                </div>
                <div className="g-fact">
                  <div className="g-fact-label">{t("Misión Social", "Social Mission")}</div>
                  <div className="g-fact-val"><strong>{t("Empleo juvenil local", "Local youth employment")}</strong><br />{t("Alternativa económica a la migración", "Economic alternative to migration")}</div>
                </div>
              </div>

              <p className="g-p">{t("El modelo operativo de Jorge Armando trasciende la producción individual. Su cooperativa ejidal en San Vicente Ferrer — donde siete marcas comparten infraestructura de palenque bajo un techo comunal — representa una respuesta estructural a la presión económica que empuja a los productores rurales a comprometer sus prácticas ancestrales.", "Jorge Armando's operating model transcends individual production. His ejido cooperative in San Vicente Ferrer — where seven brands share palenque infrastructure under one communal roof — represents a structural response to the economic pressure that pushes rural producers to compromise their ancestral practices.")}</p>

              <div className="g-pull-quote">
                <blockquote>{t("\"No somos competidores. Somos la misma familia del maguey. Si uno de nosotros pierde sus plantas silvestres, perdemos todos.\"", "\"We are not competitors. We are the same maguey family. If one of us loses their wild plants, we all lose.\"")}</blockquote>
                <cite>— Jorge Armando Rojas González, Mezcal Santo Chin-ga Dazo · San Vicente Ferrer, Puebla</cite>
              </div>
            </div>
          </section>

          <div className="g-divider" />

          <section>
            <p className="g-section-label">{t("Matriz de Maduración", "Maturation Matrix")}</p>
            <h2 className="g-h2">{t("El Tiempo del Agave: ", "The Agave's Time: ")}<em>{t("Silvestre vs. Cultivado", "Wild vs. Cultivated")}</em></h2>

            <div className="g-table-wrap">
              <table className="g-table">
                <thead>
                  <tr>
                    <th>{t("Variedad", "Variety")}</th>
                    <th>{t("Nombre Científico", "Scientific Name")}</th>
                    <th>{t("Maduración", "Maturation")}</th>
                    <th>{t("Estado", "Status")}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><span className="g-local-name">Tepeztate</span><span className="g-sci-name">Agave marmorata</span></td>
                    <td style={{fontSize:'.82rem',fontStyle:'italic',color:'var(--fg-dim)'}}>A. marmorata</td>
                    <td><span className="g-mat-pill">25–35 {t("años", "years")}</span></td>
                    <td style={{fontSize:'.82rem',color:'var(--amber-light)'}}>{t("Riesgo alto", "High risk")}</td>
                  </tr>
                  <tr>
                    <td><span className="g-local-name">Papalometl</span><span className="g-sci-name">Agave potatorum</span></td>
                    <td style={{fontSize:'.82rem',fontStyle:'italic',color:'var(--fg-dim)'}}>A. potatorum</td>
                    <td><span className="g-mat-pill">12–18 {t("años", "years")}</span></td>
                    <td style={{fontSize:'.82rem',color:'var(--amber-light)'}}>{t("Riesgo moderado", "Moderate risk")}</td>
                  </tr>
                  <tr>
                    <td><span className="g-local-name">Tobalá</span><span className="g-sci-name">Agave potatorum</span></td>
                    <td style={{fontSize:'.82rem',fontStyle:'italic',color:'var(--fg-dim)'}}>A. potatorum</td>
                    <td><span className="g-mat-pill">12–15 {t("años", "years")}</span></td>
                    <td style={{fontSize:'.82rem',color:'var(--amber-light)'}}>{t("Riesgo moderado", "Moderate risk")}</td>
                  </tr>
                  <tr>
                    <td><span className="g-local-name">Espadín</span><span className="g-sci-name">Agave angustifolia</span></td>
                    <td style={{fontSize:'.82rem',fontStyle:'italic',color:'var(--fg-dim)'}}>A. angustifolia</td>
                    <td><span className="g-mat-pill fast">7–8 {t("años", "years")}</span></td>
                    <td style={{fontSize:'.82rem',color:'var(--green-light)'}}>{t("Cultivado / Estable", "Cultivated / Stable")}</td>
                  </tr>
                  <tr>
                    <td><span className="g-local-name">Pichomel</span></td>
                    <td style={{fontSize:'.82rem',fontStyle:'italic',color:'var(--fg-dim)'}}>A. karwinskii</td>
                    <td><span className="g-mat-pill">10–15 {t("años", "years")}</span></td>
                    <td style={{fontSize:'.82rem',color:'var(--amber-light)'}}>{t("Riesgo moderado", "Moderate risk")}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <div className="g-divider" />

          <section>
            <p className="g-section-label">{t("Conclusión", "Conclusion")}</p>
            <h2 className="g-h2">{t("El Futuro del Maguey: ", "The Future of Maguey: ")}<em>{t("Resistencia o Extinción", "Resistance or Extinction")}</em></h2>

            <p className="g-p">{t("Los guardianes del maguey silvestre en Tehuacán no son simplemente productores de mezcal — son custodios de un patrimonio ecológico y cultural que se formó durante siglos de coevolución entre el agave, los murciélagos polinizadores y las comunidades humanas del sur de Puebla.", "The guardians of wild maguey in Tehuacán are not simply mezcal producers — they are stewards of an ecological and cultural heritage formed over centuries of coevolution between agave, pollinating bats, and the human communities of southern Puebla.")}</p>

            <p className="g-p">{t("La pregunta que enfrenta la siguiente generación de productores no es económica sino existencial: ¿Puede sobrevivir la producción artesanal y ancestral del mezcal en un mercado global que recompensa la escala sobre la singularidad? Los maestros de Tehuacán apuestan a que sí — pero solo si el tiempo del maguey silvestre es respetado.", "The question facing the next generation of producers is not economic but existential: Can artisanal and ancestral mezcal production survive in a global market that rewards scale over singularity? The maestros of Tehuacán bet that it can — but only if the timescale of wild maguey is respected.")}</p>
          </section>

        </main>

        <div className="g-footer-cta">
          <div className="g-footer-inner">
            <div className="g-cta-links">
              <a href="/palenques-poblanos" className="g-cta-link primary">{t("Explorar Palenques Poblanos", "Explore Puebla Palenques")}</a>
              <a href="/silvestre" className="g-cta-link secondary">{t("Agaves Silvestres", "Wild Agaves")}</a>
              <a href="https://24dejulio.com/noms" className="g-cta-link secondary">NOM Explorer</a>
            </div>
            <p className="g-editorial">{t("Reportaje verificado por el equipo editorial de 3deMayo · Nov 2026", "Reporting verified by the 3deMayo editorial team · Nov 2026")}</p>
          </div>
        </div>

      </div>
    </>
  )
}
