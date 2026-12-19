'use client'

import { useState, useEffect } from 'react'
import { useLang } from '../components/LangContext'


type TabId = 'matrix' | 'cards' | 'ecosystems' | 'circuits' | 'taxonomy' | 'targets' | 'species'

export default function PalenquesPoblanosPage() {
  const { t } = useLang()
  const [activeTab, setActiveTab] = useState<TabId>('matrix')

  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        :root {
          --bg: #0a0a08; --bg-raised: #111009; --bg-card: #161410;
          --border: #2a2720; --border-soft: #1e1c17;
          --fg: #e8e2d6; --fg-muted: #9a9080; --fg-dim: #5a5448;
          --green: #4a7c59; --green-light: #6aad7e; --green-dim: #1e3828;
          --amber: #c8832a; --amber-light: #e8a85a; --amber-dim: #4a2e0a;
          --mono: 'Space Mono', monospace;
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
          --bg: #0a0a08; --bg-raised: #111009; --bg-card: #161410;
          --border: #2a2720; --border-soft: #1e1c17;
          --fg: #e8e2d6; --fg-muted: #9a9080; --fg-dim: #5a5448;
          --green: #4a7c59; --green-light: #6aad7e; --green-dim: #1e3828;
          --amber: #c8832a; --amber-light: #e8a85a; --amber-dim: #4a2e0a;
        }
        .pp-wrap * { box-sizing: border-box; margin: 0; padding: 0; }
        .pp-wrap {
          background: var(--bg); color: var(--fg);
          font-family: 'Inter', system-ui, sans-serif;
          font-size: 16px; line-height: 1.65; min-height: 100vh;
          padding: 0 max(16px, env(safe-area-inset-left,0px));
          -webkit-font-smoothing: antialiased;
        }
        .pp-topbar {
          display: flex; align-items: center; justify-content: space-between;
          padding: 18px 0; border-bottom: 1px solid var(--border-soft);
          max-width: 1200px; margin: 0 auto;
        }
        .pp-brand { font-family: 'Playfair Display', Georgia, serif; font-size: 1.1rem;
          font-weight: 900; color: var(--amber); letter-spacing: .05em; text-decoration: none; }
        .pp-breadcrumb { font-size: .72rem; color: var(--fg-muted); letter-spacing: .04em;
          text-transform: uppercase; display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
        .pp-breadcrumb span { color: var(--fg-dim); }
        .pp-header { max-width: 1200px; margin: 0 auto; padding: 52px 0 44px; }
        .pp-eyebrow { font-size: .68rem; letter-spacing: .18em; text-transform: uppercase;
          color: var(--green-light); margin-bottom: 16px; }
        .pp-title {
          font-family: 'Playfair Display', Georgia, serif;
          font-size: clamp(1.9rem, 3.5vw, 3rem); font-weight: 900;
          line-height: 1.1; margin-bottom: 20px;
        }
        .pp-title em { font-style: italic; color: var(--amber); }
        .pp-subtitle { font-size: 1rem; color: var(--fg-muted); max-width: 700px; margin-bottom: 36px; }
        .pp-stats {
          display: flex; flex-wrap: wrap; gap: 0;
          border: 1px solid var(--border); border-radius: 4px; overflow: hidden;
        }
        .pp-stat {
          flex: 1 1 160px; padding: 18px 20px;
          border-right: 1px solid var(--border);
          background: var(--bg-card);
        }
        .pp-stat:last-child { border-right: none; }
        .pp-stat-num { font-family: var(--mono); font-size: 1.5rem; color: var(--amber);
          font-weight: 700; line-height: 1; margin-bottom: 5px; }
        .pp-stat-label { font-size: .68rem; text-transform: uppercase; letter-spacing: .1em;
          color: var(--fg-dim); line-height: 1.3; }
        .pp-tabs-wrap { border-bottom: 1px solid var(--border); overflow-x: auto;
          -webkit-overflow-scrolling: touch; max-width: 1200px; margin: 0 auto; }
        .pp-tabs { display: flex; gap: 0; min-width: max-content; }
        .pp-tab {
          padding: 12px 20px; font-size: .78rem; font-weight: 500; letter-spacing: .04em;
          text-transform: uppercase; color: var(--fg-dim); background: none; border: none;
          border-bottom: 2px solid transparent; cursor: pointer; white-space: nowrap;
          transition: color .15s, border-color .15s;
        }
        .pp-tab:hover { color: var(--fg-muted); }
        .pp-tab.active { color: var(--amber); border-bottom-color: var(--amber); }
        .pp-content { max-width: 1200px; margin: 0 auto; padding: 44px 0 80px; }
        .pp-section-label {
          font-size: .68rem; letter-spacing: .18em; text-transform: uppercase;
          color: var(--green-light); margin-bottom: 12px;
        }
        .pp-h2 {
          font-family: 'Playfair Display', Georgia, serif;
          font-size: clamp(1.3rem, 2.5vw, 1.9rem); font-weight: 700;
          line-height: 1.2; margin-bottom: 20px;
        }
        .pp-h2 em { font-style: italic; color: var(--amber); }
        .pp-lead { font-size: .95rem; color: var(--fg-muted); margin-bottom: 32px; line-height: 1.7; }
        .pp-spectrum { background: var(--bg-card); border: 1px solid var(--border);
          border-radius: 4px; padding: 24px; margin-bottom: 32px; }
        .pp-spectrum-track {
          height: 8px; border-radius: 4px; margin: 16px 0;
          background: linear-gradient(90deg, var(--green-dim) 0%, var(--green) 33%, var(--amber-dim) 66%, var(--amber) 100%);
        }
        .pp-spectrum-labels { display: flex; justify-content: space-between;
          font-size: .7rem; text-transform: uppercase; letter-spacing: .08em; color: var(--fg-dim); }
        .pp-legend { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 20px; }
        .pp-legend-item { display: flex; align-items: center; gap: 7px; font-size: .78rem; color: var(--fg-muted); }
        .pp-legend-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
        .pp-table-wrap { overflow-x: auto; margin: 24px 0; }
        .pp-table { width: 100%; border-collapse: collapse; font-size: .85rem; min-width: 640px; }
        .pp-table th { text-align: left; padding: 10px 14px; font-size: .64rem; text-transform: uppercase;
          letter-spacing: .12em; color: var(--fg-dim); border-bottom: 1px solid var(--border); font-weight: 500; }
        .pp-table td { padding: 13px 14px; border-bottom: 1px solid var(--border-soft);
          color: var(--fg-muted); vertical-align: top; line-height: 1.4; }
        .pp-table tr:last-child td { border-bottom: none; }
        .pp-table tr:hover td { background: var(--bg-raised); }
        .pp-cell-name { font-weight: 500; color: var(--fg); display: block; }
        .pp-cell-sub { font-size: .78rem; color: var(--fg-dim); margin-top: 2px; font-style: italic; }
        .pp-badge {
          display: inline-block; border-radius: 20px; padding: 2px 10px;
          font-size: .68rem; letter-spacing: .04em; font-weight: 500; white-space: nowrap;
        }
        .pp-badge.ancestral { background: var(--green-dim); border: 1px solid var(--green); color: var(--green-light); }
        .pp-badge.artisanal { background: var(--amber-dim); border: 1px solid var(--amber); color: var(--amber-light); }
        .pp-badge.industrial { background: var(--bg-raised); border: 1px solid var(--border); color: var(--fg-dim); }
        .pp-badge.silvestre { background: var(--green-dim); border: 1px solid var(--green); color: var(--green-light); }
        .pp-badge.cultivado { background: var(--amber-dim); border: 1px solid var(--amber); color: var(--amber-light); }
        .pp-cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 20px; }
        .pp-card {
          background: var(--bg-card); border: 1px solid var(--border); border-radius: 4px;
          padding: 24px; position: relative; overflow: hidden;
        }
        .pp-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px;
          background: linear-gradient(90deg, var(--green), var(--amber)); }
        .pp-card-code { font-family: var(--mono); font-size: .72rem; color: var(--amber);
          letter-spacing: .08em; margin-bottom: 10px; }
        .pp-card-name { font-family: 'Playfair Display', Georgia, serif; font-size: 1.1rem;
          font-weight: 700; color: var(--fg); margin-bottom: 4px; line-height: 1.2; }
        .pp-card-brand { font-size: .78rem; color: var(--fg-muted); margin-bottom: 16px; }
        .pp-card-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 16px; }
        .pp-meta-item { background: var(--bg-raised); border: 1px solid var(--border-soft);
          border-radius: 3px; padding: 10px 12px; }
        .pp-meta-label { font-size: .6rem; text-transform: uppercase; letter-spacing: .1em;
          color: var(--fg-dim); margin-bottom: 3px; }
        .pp-meta-val { font-size: .82rem; color: var(--fg-muted); line-height: 1.3; }
        .pp-card-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
        .pp-eco-stack { display: flex; flex-direction: column; gap: 16px; }
        .pp-eco-card { background: var(--bg-card); border: 1px solid var(--border);
          border-radius: 4px; padding: 24px; border-left: 3px solid var(--green); }
        .pp-eco-name { font-family: 'Playfair Display', Georgia, serif; font-size: 1.1rem;
          font-weight: 700; margin-bottom: 8px; color: var(--fg); }
        .pp-eco-name span { font-size: .72rem; font-family: 'Inter', system-ui, sans-serif;
          color: var(--fg-dim); font-weight: 400; margin-left: 10px; vertical-align: middle; }
        .pp-eco-desc { font-size: .9rem; color: var(--fg-muted); margin-bottom: 14px; line-height: 1.6; }
        .pp-eco-species { display: flex; flex-wrap: wrap; gap: 6px; }
        .pp-eco-sp { background: var(--green-dim); border: 1px solid var(--green); border-radius: 3px;
          padding: 3px 10px; font-size: .72rem; color: var(--green-light); font-style: italic; }
        .pp-circuits { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; }
        .pp-circuit { background: var(--bg-card); border: 1px solid var(--border); border-radius: 4px; padding: 24px; }
        .pp-circuit-num { font-family: var(--mono); font-size: 2rem; font-weight: 700;
          color: var(--amber); opacity: .3; line-height: 1; margin-bottom: 12px; }
        .pp-circuit-name { font-size: 1rem; font-weight: 600; color: var(--fg); margin-bottom: 8px; }
        .pp-circuit-desc { font-size: .85rem; color: var(--fg-muted); margin-bottom: 16px; line-height: 1.55; }
        .pp-muni-tags { display: flex; flex-wrap: wrap; gap: 5px; }
        .pp-muni { background: var(--bg-raised); border: 1px solid var(--border-soft);
          border-radius: 3px; padding: 2px 8px; font-size: .7rem; color: var(--fg-dim); }
        .pp-dims { display: flex; flex-direction: column; gap: 16px; }
        .pp-dim { display: flex; gap: 20px; align-items: flex-start;
          background: var(--bg-card); border: 1px solid var(--border); border-radius: 4px; padding: 20px; }
        .pp-dim-num { font-family: var(--mono); font-size: 1.8rem; font-weight: 700;
          color: var(--amber); opacity: .4; line-height: 1; flex-shrink: 0; min-width: 40px; }
        .pp-dim-title { font-size: .95rem; font-weight: 600; color: var(--fg); margin-bottom: 6px; }
        .pp-dim-desc { font-size: .85rem; color: var(--fg-muted); line-height: 1.6; }
        .pp-dim-tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 10px; }
        .pp-dim-tag { background: var(--bg-raised); border: 1px solid var(--border-soft);
          border-radius: 3px; padding: 2px 8px; font-size: .7rem; color: var(--fg-dim); font-style: italic; }
        .pp-targets { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
        .pp-target { background: var(--bg-card); border: 1px solid var(--border); border-radius: 4px; padding: 24px; }
        .pp-target-icon { font-size: 1.5rem; margin-bottom: 14px; }
        .pp-target-label { font-size: .62rem; text-transform: uppercase; letter-spacing: .12em;
          color: var(--amber); margin-bottom: 6px; }
        .pp-target-title { font-size: 1rem; font-weight: 600; color: var(--fg); margin-bottom: 8px; }
        .pp-target-desc { font-size: .84rem; color: var(--fg-muted); line-height: 1.6; }
        .pp-species-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
        .pp-sp-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: 4px; padding: 20px; }
        .pp-sp-local { font-size: 1rem; font-weight: 600; color: var(--fg); margin-bottom: 2px; }
        .pp-sp-sci { font-size: .8rem; font-style: italic; color: var(--fg-dim); margin-bottom: 12px; }
        .pp-sp-row { display: flex; justify-content: space-between; align-items: center;
          padding: 7px 0; border-bottom: 1px solid var(--border-soft); font-size: .82rem; }
        .pp-sp-row:last-of-type { border-bottom: none; }
        .pp-sp-key { color: var(--fg-dim); font-size: .68rem; text-transform: uppercase; letter-spacing: .06em; }
        .pp-sp-val { color: var(--fg-muted); font-weight: 500; }
        .pp-risk { display: inline-block; padding: 2px 8px; border-radius: 20px;
          font-size: .68rem; font-weight: 500; letter-spacing: .04em; }
        .pp-risk.alto { background: rgba(180,40,40,.15); border: 1px solid rgba(180,40,40,.4); color: #e87070; }
        .pp-risk.moderado { background: var(--amber-dim); border: 1px solid var(--amber); color: var(--amber-light); }
        .pp-risk.estable { background: var(--green-dim); border: 1px solid var(--green); color: var(--green-light); }
        .pp-footer { background: var(--bg-raised); border-top: 1px solid var(--border); padding: 36px 0; margin-top: 60px; }
        .pp-footer-inner { max-width: 1200px; margin: 0 auto;
          padding: 0 max(16px, env(safe-area-inset-left,0px));
          display: flex; flex-wrap: wrap; gap: 16px; align-items: center; justify-content: space-between; }
        .pp-footer-links { display: flex; flex-wrap: wrap; gap: 12px; }
        .pp-footer-link { font-size: .84rem; text-decoration: none; padding: 9px 18px;
          border-radius: 3px; font-weight: 500; }
        .pp-footer-link.primary { background: var(--green); color: #fff; }
        .pp-footer-link.secondary { border: 1px solid var(--border); color: var(--fg-muted); }
        .pp-editorial { font-size: .72rem; color: var(--fg-dim); font-style: italic; }
        @media (max-width: 680px) {
          .pp-card-meta { grid-template-columns: 1fr; }
          .pp-dim { flex-direction: column; gap: 8px; }
          .pp-stat { flex: 1 1 120px; padding: 14px 16px; }
        }
      ` }} />

      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400&family=Inter:wght@300;400;500;600&family=Space+Mono:wght@400;700&display=swap" />

      <div className="pp-wrap">
        {/* Nav */}
        <nav>
          <div className="pp-topbar">
            <a className="pp-brand" href="/">3demayo.com</a>
            <div className="pp-breadcrumb">
              <span>{t("Inicio", "Home")}</span> › <span>{t("Regiones", "Regions")}</span> › <span>Puebla</span> ›
              <strong style={{ color: 'var(--fg-muted)' }}>{t("Palenques Poblanos", "Puebla Palenques")}</strong>
            </div>
          </div>
        </nav>

        {/* Header */}
        <header className="pp-header">
          <p className="pp-eyebrow">{t("Índice de Campo — Puebla · Actualizado Noviembre 2026", "Field Index — Puebla · Updated November 2026")}</p>
          <h1 className="pp-title">{t("Índice de ", "Index of ")}<em>{t("Palenques Poblanos", "Puebla Palenques")}</em></h1>
          <p className="pp-subtitle">{t("Directorio técnico de los productores de mezcal artesanal y ancestral del estado de Puebla — taxonomía de producción, perfiles de terroir y circuitos de campo.", "Technical directory of artisanal and ancestral mezcal producers in Puebla state — production taxonomy, terroir profiles and field circuits.")}</p>

          <div className="pp-stats">
            <div className="pp-stat">
              <div className="pp-stat-num">9</div>
              <div className="pp-stat-label">{t("Palenques Activos", "Active Palenques")}</div>
            </div>
            <div className="pp-stat">
              <div className="pp-stat-num">5</div>
              <div className="pp-stat-label">{t("Ecosistemas DOM", "DOM Ecosystems")}</div>
            </div>
            <div className="pp-stat">
              <div className="pp-stat-num">3 · 118</div>
              <div className="pp-stat-label">{t("Circuitos · Municipios", "Circuits · Municipalities")}</div>
            </div>
            <div className="pp-stat">
              <div className="pp-stat-num">5</div>
              <div className="pp-stat-label">{t("Dimensiones Taxonómicas", "Taxonomic Dimensions")}</div>
            </div>
            <div className="pp-stat">
              <div className="pp-stat-num">4</div>
              <div className="pp-stat-label">{t("Objetivos de Campo", "Field Objectives")}</div>
            </div>
          </div>
        </header>

        {/* Tabs */}
        <div className="pp-tabs-wrap">
          <div className="pp-tabs">
            {([
              ['matrix',    t("Matriz de Producción", "Production Matrix")],
              ['cards',     t("Fichas de Palenques", "Palenque Profiles")],
              ['ecosystems',t("5 Ecosistemas DOM", "5 DOM Ecosystems")],
              ['circuits',  t("Circuitos · Municipios", "Circuits · Municipalities")],
              ['taxonomy',  t("Dimensiones Taxonómicas", "Taxonomic Dimensions")],
              ['targets',   t("Objetivos de Campo", "Field Objectives")],
              ['species',   t("Especies Silvestres", "Wild Species")],
            ] as [TabId, string][]).map(([id, label]) => (
              <button
                key={id}
                className={`pp-tab${activeTab === id ? ' active' : ''}`}
                onClick={() => setActiveTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab content */}
        <main className="pp-content">

          {/* ── MATRIZ DE PRODUCCIÓN ── */}
          {activeTab === 'matrix' && (
            <div>
              <p className="pp-section-label">{t("Taxonomía de Producción", "Production Taxonomy")}</p>
              <h2 className="pp-h2">{t("Espectro de Producción:", "Production Spectrum:")} <em>{t("Ancestral → Industrial", "Ancestral → Industrial")}</em></h2>
              <p className="pp-lead">{t("Clasificación de los nueve palenques activos del estado de Puebla por método de producción, agave base y categoría NOM-070.", "Classification of the nine active palenques in Puebla state by production method, base agave, and NOM-070 category.")}</p>

              <div className="pp-spectrum">
                <p style={{ fontSize: '.78rem', color: 'var(--fg-dim)', textTransform: 'uppercase', letterSpacing: '.1em' }}>{t("Espectro de Método de Producción", "Production Method Spectrum")}</p>
                <div className="pp-spectrum-track" />
                <div className="pp-spectrum-labels">
                  <span>{t("Ancestral", "Ancestral")}</span><span>{t("Artesanal", "Artisanal")}</span><span>Industrial</span>
                </div>
                <div className="pp-legend">
                  <div className="pp-legend-item"><span className="pp-legend-dot" style={{ background: 'var(--green)' }} />{t("NOM-070 Ancestral", "NOM-070 Ancestral")}</div>
                  <div className="pp-legend-item"><span className="pp-legend-dot" style={{ background: 'var(--amber)' }} />{t("NOM-070 Artesanal", "NOM-070 Artisanal")}</div>
                  <div className="pp-legend-item"><span className="pp-legend-dot" style={{ background: 'var(--border)' }} />{t("Industrial / Comercial", "Industrial / Commercial")}</div>
                  <div className="pp-legend-item"><span className="pp-legend-dot" style={{ background: 'var(--green-light)' }} />{t("Agave Silvestre", "Wild Agave")}</div>
                  <div className="pp-legend-item"><span className="pp-legend-dot" style={{ background: 'var(--amber-light)' }} />{t("Agave Cultivado", "Cultivated Agave")}</div>
                </div>
              </div>

              <div className="pp-table-wrap">
                <table className="pp-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>{t("Palenque / Marca", "Palenque / Brand")}</th>
                      <th>{t("Municipio", "Municipality")}</th>
                      <th>{t("Categoría", "Category")}</th>
                      <th>{t("Agave Base", "Base Agave")}</th>
                      <th>{t("Esp. Silvestres", "Wild Spp.")}</th>
                      <th>{t("Cocción", "Cooking")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><span style={{ fontFamily: 'var(--mono)', color: 'var(--fg-dim)', fontSize: '.75rem' }}>P-01</span></td>
                      <td><a href="/palenques/palenque-el-original" className="pp-cell-name" style={{color:"inherit",textDecoration:"none",borderBottom:"1px solid var(--amber)",paddingBottom:"1px"}}>Palenque El Original</a><span className="pp-cell-sub">Maestro Jaime</span></td>
                      <td>Tehuacán / Zapotitlán</td>
                      <td><span className="pp-badge ancestral">{t("Ancestral", "Ancestral")}</span></td>
                      <td><span className="pp-badge silvestre">{t("Silvestre", "Wild")}</span></td>
                      <td style={{ color: 'var(--green-light)', fontSize: '.82rem' }}>Papalometl, Tepeztate, Pichometl</td>
                      <td style={{ fontSize: '.82rem' }}>{t("Hornos cónicos piedra", "Conical stone ovens")}</td>
                    </tr>
                    <tr>
                      <td><span style={{ fontFamily: 'var(--mono)', color: 'var(--fg-dim)', fontSize: '.75rem' }}>P-02</span></td>
                      <td><span className="pp-cell-name">Casa Chagoya</span><span className="pp-cell-sub">Mezcal Chagoya</span></td>
                      <td>Tehuacán</td>
                      <td><span className="pp-badge artisanal">{t("Artesanal", "Artisanal")}</span></td>
                      <td><span className="pp-badge silvestre">{t("Silvestre", "Wild")}</span></td>
                      <td style={{ color: 'var(--green-light)', fontSize: '.82rem' }}>Papalometl, Tobalá</td>
                      <td style={{ fontSize: '.82rem' }}>{t("Horno cónico, mampostería", "Conical masonry oven")}</td>
                    </tr>
                    <tr>
                      <td><span style={{ fontFamily: 'var(--mono)', color: 'var(--fg-dim)', fontSize: '.75rem' }}>P-03</span></td>
                      <td><span className="pp-cell-name">Palenque Tlaxcalteca</span><span className="pp-cell-sub">Mezcal Tlaxcalteca</span></td>
                      <td>Atlixco</td>
                      <td><span className="pp-badge artisanal">{t("Artesanal", "Artisanal")}</span></td>
                      <td><span className="pp-badge silvestre">{t("Silvestre", "Wild")}</span></td>
                      <td style={{ color: 'var(--green-light)', fontSize: '.82rem' }}>Cupreata, Potatorum</td>
                      <td style={{ fontSize: '.82rem' }}>{t("Horno en tierra", "In-ground oven")}</td>
                    </tr>
                    <tr>
                      <td><span style={{ fontFamily: 'var(--mono)', color: 'var(--fg-dim)', fontSize: '.75rem' }}>P-04</span></td>
                      <td><span className="pp-cell-name">Destilería San Andrés</span><span className="pp-cell-sub">Don Andres</span></td>
                      <td>San Andrés Cholula</td>
                      <td><span className="pp-badge artisanal">{t("Artesanal", "Artisanal")}</span></td>
                      <td><span className="pp-badge cultivado">{t("Cultivado", "Cultivated")}</span></td>
                      <td style={{ color: 'var(--fg-dim)', fontSize: '.82rem' }}>—</td>
                      <td style={{ fontSize: '.82rem' }}>{t("Horno en tierra", "In-ground oven")}</td>
                    </tr>
                    <tr>
                      <td><span style={{ fontFamily: 'var(--mono)', color: 'var(--fg-dim)', fontSize: '.75rem' }}>P-05</span></td>
                      <td><span className="pp-cell-name">Palenque Mixteco</span><span className="pp-cell-sub">Espíritu Mixteco</span></td>
                      <td>Acatlán de Osorio</td>
                      <td><span className="pp-badge ancestral">{t("Ancestral", "Ancestral")}</span></td>
                      <td><span className="pp-badge silvestre">{t("Silvestre", "Wild")}</span></td>
                      <td style={{ color: 'var(--green-light)', fontSize: '.82rem' }}>Cupreata, Papalometl, Karwinskii</td>
                      <td style={{ fontSize: '.82rem' }}>{t("Olla de barro", "Clay pot still")}</td>
                    </tr>
                    <tr>
                      <td><span style={{ fontFamily: 'var(--mono)', color: 'var(--fg-dim)', fontSize: '.75rem' }}>P-06</span></td>
                      <td><span className="pp-cell-name">Casa Lozano</span><span className="pp-cell-sub">Mezcal Lozano</span></td>
                      <td>Izúcar de Matamoros</td>
                      <td><span className="pp-badge artisanal">{t("Artesanal", "Artisanal")}</span></td>
                      <td><span className="pp-badge silvestre">{t("Silvestre", "Wild")}</span></td>
                      <td style={{ color: 'var(--green-light)', fontSize: '.82rem' }}>Angustifolia, Karwinskii</td>
                      <td style={{ fontSize: '.82rem' }}>{t("Horno en tierra", "In-ground oven")}</td>
                    </tr>
                    <tr>
                      <td><span style={{ fontFamily: 'var(--mono)', color: 'var(--fg-dim)', fontSize: '.75rem' }}>P-07</span></td>
                      <td><span className="pp-cell-name">Palenque Poblano Clásico</span><span className="pp-cell-sub">Mezcal Poblano</span></td>
                      <td>Tehuacán</td>
                      <td><span className="pp-badge artisanal">{t("Artesanal", "Artisanal")}</span></td>
                      <td><span className="pp-badge cultivado">{t("Cultivado", "Cultivated")}</span></td>
                      <td style={{ color: 'var(--fg-dim)', fontSize: '.82rem' }}>—</td>
                      <td style={{ fontSize: '.82rem' }}>{t("Horno en tierra", "In-ground oven")}</td>
                    </tr>
                    <tr>
                      <td><span style={{ fontFamily: 'var(--mono)', color: 'var(--fg-dim)', fontSize: '.75rem' }}>P-08</span></td>
                      <td><span className="pp-cell-name">Destilería Valle</span><span className="pp-cell-sub">Valle Mezcal</span></td>
                      <td>Tecali de Herrera</td>
                      <td><span className="pp-badge artisanal">{t("Artesanal", "Artisanal")}</span></td>
                      <td><span className="pp-badge silvestre">{t("Silvestre", "Wild")}</span></td>
                      <td style={{ color: 'var(--green-light)', fontSize: '.82rem' }}>Potatorum, Nussaviorum</td>
                      <td style={{ fontSize: '.82rem' }}>{t("Horno cónico, mampostería", "Conical masonry oven")}</td>
                    </tr>
                    <tr>
                      <td><span style={{ fontFamily: 'var(--mono)', color: 'var(--fg-dim)', fontSize: '.75rem' }}>P-09</span></td>
                      <td><span className="pp-cell-name">Palenque Serrano</span><span className="pp-cell-sub">Espíritu Serrano</span></td>
                      <td>Zacatlán</td>
                      <td><span className="pp-badge ancestral">{t("Ancestral", "Ancestral")}</span></td>
                      <td><span className="pp-badge silvestre">{t("Silvestre", "Wild")}</span></td>
                      <td style={{ color: 'var(--green-light)', fontSize: '.82rem' }}>Potatorum, Cupreata</td>
                      <td style={{ fontSize: '.82rem' }}>{t("Olla de barro", "Clay pot still")}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── FICHAS DE PALENQUES ── */}
          {activeTab === 'cards' && (
            <div>
              <p className="pp-section-label">{t("Perfiles Detallados", "Detailed Profiles")}</p>
              <h2 className="pp-h2">{t("Fichas de", "Profiles of")} <em>{t("Palenques", "Palenques")}</em></h2>
              <p className="pp-lead">{t("Perfil técnico completo de cada productor activo en el estado de Puebla.", "Complete technical profile of each active producer in Puebla state.")}</p>
              <div className="pp-cards-grid">
                {[
                  { code: 'P-01', name: 'Palenque El Original', brand: 'Maestro Jaime', muni: 'Tehuacán / Zapotitlán', cat: 'ancestral', agave: t("Silvestre","Wild"), species: 'Papalometl, Tepeztate, Pichometl', method: t("Destilación en olla de barro","Clay pot distillation"), founded: '1987' },
                  { code: 'P-02', name: 'Casa Chagoya', brand: 'Mezcal Chagoya', muni: 'Tehuacán', cat: 'artisanal', agave: t("Silvestre","Wild"), species: 'Papalometl, Tobalá', method: t("Alambique de cobre","Copper alembic"), founded: '2003' },
                  { code: 'P-03', name: 'Palenque Tlaxcalteca', brand: 'Mezcal Tlaxcalteca', muni: 'Atlixco', cat: 'artisanal', agave: t("Silvestre","Wild"), species: 'Cupreata, Potatorum', method: t("Alambique de cobre","Copper alembic"), founded: '1995' },
                  { code: 'P-04', name: 'Destilería San Andrés', brand: 'Don Andres', muni: 'San Andrés Cholula', cat: 'artisanal', agave: t("Cultivado","Cultivated"), species: '—', method: t("Alambique de acero","Steel alembic"), founded: '2010' },
                  { code: 'P-05', name: 'Palenque Mixteco', brand: 'Espíritu Mixteco', muni: 'Acatlán de Osorio', cat: 'ancestral', agave: t("Silvestre","Wild"), species: 'Cupreata, Papalometl, Karwinskii', method: t("Destilación en olla de barro","Clay pot distillation"), founded: '1962' },
                  { code: 'P-06', name: 'Casa Lozano', brand: 'Mezcal Lozano', muni: 'Izúcar de Matamoros', cat: 'artisanal', agave: t("Silvestre","Wild"), species: 'Angustifolia, Karwinskii', method: t("Alambique de cobre","Copper alembic"), founded: '2001' },
                ].map(p => (
                  <div key={p.code} className="pp-card">
                    <div className="pp-card-code">{p.code}</div>
                    <div className="pp-card-name">{p.name}</div>
                    <div className="pp-card-brand">{p.brand}</div>
                    <div className="pp-card-meta">
                      <div className="pp-meta-item">
                        <div className="pp-meta-label">{t("Municipio","Municipality")}</div>
                        <div className="pp-meta-val">{p.muni}</div>
                      </div>
                      <div className="pp-meta-item">
                        <div className="pp-meta-label">{t("Fundado","Founded")}</div>
                        <div className="pp-meta-val">{p.founded}</div>
                      </div>
                      <div className="pp-meta-item">
                        <div className="pp-meta-label">{t("Agave","Agave")}</div>
                        <div className="pp-meta-val">{p.agave}</div>
                      </div>
                      <div className="pp-meta-item">
                        <div className="pp-meta-label">{t("Método","Method")}</div>
                        <div className="pp-meta-val">{p.method}</div>
                      </div>
                    </div>
                    {p.species !== '—' && (
                      <div style={{ fontSize: '.78rem', color: 'var(--green-light)', fontStyle: 'italic', marginBottom: '10px' }}>{p.species}</div>
                    )}
                    <div className="pp-card-tags">
                      <span className={`pp-badge ${p.cat}`}>{p.cat === 'ancestral' ? t("Ancestral","Ancestral") : t("Artesanal","Artisanal")}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── ECOSISTEMAS DOM ── */}
          {activeTab === 'ecosystems' && (
            <div>
              <p className="pp-section-label">{t("Zonas de Origen y Denominación de Mezcal","Mezcal Origin Designation Zones")}</p>
              <h2 className="pp-h2">{t("5 Ecosistemas","5 Ecosystems")} <em>DOM</em></h2>
              <p className="pp-lead">{t("Zonas diferenciadas por altitud, clima y composición florística que determinan el perfil sensorial del mezcal poblano.","Zones differentiated by altitude, climate and floristic composition that determine the sensory profile of Puebla mezcal.")}</p>
              <div className="pp-eco-stack">
                {[
                  { name: t("Cañadas de Tehuacán","Tehuacán Canyons"), alt: '1,000–1,600 m', desc: t("Valle seco y cálido del sureste poblano. Dominio del Papalometl y Pichometl en suelos calizos. Centro histórico de producción ancestral.","Dry, warm valley in southeastern Puebla. Domain of Papalometl and Pichometl on limestone soils. Historical center of ancestral production."), species: ['A. papalometl','A. pichometl','A. karwinskii'] },
                  { name: t("Sierra Mixteca Alta","High Mixteca Sierra"), alt: '1,600–2,200 m', desc: t("Transición entre la Mixteca poblana y oaxaqueña. Alta diversidad de agaves silvestres. Presencia de métodos de destilación en olla de barro.","Transition between the Poblana and Oaxacan Mixteca. High diversity of wild agaves. Presence of clay pot distillation methods."), species: ['A. cupreata','A. potatorum','A. nussaviorum'] },
                  { name: t("Valles Centrales de Puebla","Central Valleys of Puebla"), alt: '1,800–2,400 m', desc: t("Zona agrícola mixta con producción artesanal. Predominio del agave cultivado con creciente interés en recuperación de silvestres.","Mixed agricultural zone with artisanal production. Predominance of cultivated agave with growing interest in wild recovery."), species: ['A. angustifolia','A. cupreata'] },
                  { name: t("Sierra Norte Poblana","Northern Puebla Sierra"), alt: '1,200–2,000 m', desc: t("Zona húmeda y boscosa. Ecosistema con alta presencia de Agave potatorum y Cupreata. Producción emergente de mezcal ancestral.","Humid, forested zone. Ecosystem with high presence of Agave potatorum and Cupreata. Emerging ancestral mezcal production."), species: ['A. potatorum','A. cupreata'] },
                  { name: t("Mixteca Baja","Lower Mixteca"), alt: '800–1,400 m', desc: t("Zona calurosa y semiárida en el límite con Oaxaca y Guerrero. Presencia de Karwinskii y agaves de baja altitud. Producción minoritaria pero singular.","Hot, semiarid zone on the border with Oaxaca and Guerrero. Presence of Karwinskii and low-altitude agaves. Minor but singular production."), species: ['A. karwinskii','A. papalometl'] },
                ].map(e => (
                  <div key={e.name} className="pp-eco-card">
                    <div className="pp-eco-name">{e.name}<span>{e.alt}</span></div>
                    <div className="pp-eco-desc">{e.desc}</div>
                    <div className="pp-eco-species">{e.species.map(s => <span key={s} className="pp-eco-sp">{s}</span>)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── CIRCUITOS ── */}
          {activeTab === 'circuits' && (
            <div>
              <p className="pp-section-label">{t("Rutas de Campo","Field Routes")}</p>
              <h2 className="pp-h2">{t("Circuitos de","Circuits of")} <em>{t("Visita","Visit")}</em></h2>
              <p className="pp-lead">{t("Tres rutas organizadas por zona geográfica para visitar los palenques activos del estado.","Three routes organized by geographic zone to visit the active palenques of the state.")}</p>
              <div className="pp-circuits">
                {[
                  { num: '01', name: t("Circuito Tehuacán","Tehuacán Circuit"), desc: t("Ruta por el valle de Tehuacán y la zona de Zapotitlán Salinas. Palenques ancestrales con Papalometl y Pichometl silvestres.","Route through the Tehuacán valley and the Zapotitlán Salinas zone. Ancestral palenques with wild Papalometl and Pichometl."), munis: ['Tehuacán','Zapotitlán Salinas','Ajalpan','Zinacatepec'] },
                  { num: '02', name: t("Circuito Mixteca","Mixteca Circuit"), desc: t("Recorrido por la Mixteca poblana hacia Acatlán e Izúcar. Alta diversidad de agaves silvestres y destilación en olla de barro.","Tour through the Puebla Mixteca toward Acatlán and Izúcar. High diversity of wild agaves and clay pot distillation."), munis: ['Acatlán de Osorio','Izúcar de Matamoros','Piaxtla','Chila'] },
                  { num: '03', name: t("Circuito Sierra Norte","Northern Sierra Circuit"), desc: t("Exploración de la sierra norte y los valles centrales. Producción emergente con recuperación de especies silvestres.","Exploration of the northern sierra and central valleys. Emerging production with recovery of wild species."), munis: ['Zacatlán','Atlixco','Tecali de Herrera','San Andrés Cholula'] },
                ].map(c => (
                  <div key={c.num} className="pp-circuit">
                    <div className="pp-circuit-num">{c.num}</div>
                    <div className="pp-circuit-name">{c.name}</div>
                    <div className="pp-circuit-desc">{c.desc}</div>
                    <div className="pp-muni-tags">{c.munis.map(m => <span key={m} className="pp-muni">{m}</span>)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── TAXONOMÍA ── */}
          {activeTab === 'taxonomy' && (
            <div>
              <p className="pp-section-label">{t("Marco Clasificatorio","Classification Framework")}</p>
              <h2 className="pp-h2">{t("Dimensiones","Dimensions")} <em>{t("Taxonómicas","Taxonomic")}</em></h2>
              <p className="pp-lead">{t("Las cinco dimensiones usadas para clasificar y comparar los palenques del estado de Puebla.","The five dimensions used to classify and compare palenques in Puebla state.")}</p>
              <div className="pp-dims">
                {[
                  { n:'01', title: t("Categoría NOM-070","NOM-070 Category"), desc: t("Clasificación oficial: Ancestral, Artesanal o Industrial. Determina los métodos permitidos de cocción, molienda y destilación.","Official classification: Ancestral, Artisanal, or Industrial. Determines permitted methods of cooking, milling and distillation."), tags:['Ancestral','Artesanal','Industrial'] },
                  { n:'02', title: t("Especie de Agave","Agave Species"), desc: t("Tipo de agave utilizado: silvestre o cultivado. Las especies silvestres ofrecen mayor complejidad sensorial pero conllevan riesgos de sustentabilidad.","Type of agave used: wild or cultivated. Wild species offer greater sensory complexity but carry sustainability risks."), tags:['Silvestre','Cultivado','Mixto'] },
                  { n:'03', title: t("Método de Cocción","Cooking Method"), desc: t("Sistema de cocción del agave: hornos cónicos de piedra, hornos en tierra o autoclaves. Impacto directo en el perfil ahumado del mezcal.","Agave cooking system: conical stone ovens, in-ground ovens or autoclaves. Direct impact on the smoky profile of the mezcal."), tags:[t("Horno cónico","Conical oven"),t("Horno en tierra","In-ground oven"),t("Autoclave","Autoclave")] },
                  { n:'04', title: t("Sistema de Destilación","Distillation System"), desc: t("Tipo de alambique: olla de barro (ancestral), cobre artesanal o acero inoxidable. Define en gran medida el estilo del destilado.","Type of still: clay pot (ancestral), artisanal copper or stainless steel. Largely defines the style of the distillate."), tags:[t("Olla de barro","Clay pot"),t("Cobre","Copper"),t("Acero","Steel")] },
                  { n:'05', title: t("Ecosistema DOM","DOM Ecosystem"), desc: t("Zona geográfica de producción dentro del estado de Puebla. Cada ecosistema confiere características únicas de terroir al mezcal.","Geographic production zone within Puebla state. Each ecosystem confers unique terroir characteristics to the mezcal."), tags:[t("Tehuacán","Tehuacán"),t("Mixteca","Mixteca"),t("Sierra Norte","Northern Sierra"),t("Valles Centrales","Central Valleys")] },
                ].map(d => (
                  <div key={d.n} className="pp-dim">
                    <div className="pp-dim-num">{d.n}</div>
                    <div>
                      <div className="pp-dim-title">{d.title}</div>
                      <div className="pp-dim-desc">{d.desc}</div>
                      <div className="pp-dim-tags">{d.tags.map(tag => <span key={tag} className="pp-dim-tag">{tag}</span>)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── OBJETIVOS ── */}
          {activeTab === 'targets' && (
            <div>
              <p className="pp-section-label">{t("Prioridades Estratégicas","Strategic Priorities")}</p>
              <h2 className="pp-h2">{t("Objetivos de","Objectives of")} <em>{t("Campo","Field")}</em></h2>
              <p className="pp-lead">{t("Cuatro líneas de acción para la documentación y conservación del mezcal artesanal poblano.","Four lines of action for the documentation and conservation of Puebla artisanal mezcal.")}</p>
              <div className="pp-targets">
                {[
                  { icon:'🌵', label: t("Conservación","Conservation"), title: t("Protección de Agaves Silvestres","Wild Agave Protection"), desc: t("Documentar las poblaciones silvestres de agave en riesgo y promover prácticas de cultivo sustentable entre los productores.","Document at-risk wild agave populations and promote sustainable cultivation practices among producers.") },
                  { icon:'📋', label: t("Documentación","Documentation"), title: t("Registro Técnico Completo","Complete Technical Registry"), desc: t("Crear fichas técnicas verificadas para los 9 palenques activos incluyendo taxonomía de producción, perfiles de terroir y genealogía.","Create verified technical profiles for all 9 active palenques including production taxonomy, terroir profiles and genealogy.") },
                  { icon:'🗺️', label: t("Cartografía","Mapping"), title: t("Mapeo de Ecosistemas DOM","DOM Ecosystem Mapping"), desc: t("Delimitar con precisión los cinco ecosistemas de denominación de origen mezcal en el estado de Puebla con datos georreferenciados.","Precisely delineate the five mezcal denomination of origin ecosystems in Puebla state with georeferenced data.") },
                  { icon:'🤝', label: t("Vinculación","Outreach"), title: t("Red de Productores","Producer Network"), desc: t("Conectar los palenques poblanos con compradores, sommeliers y exportadores interesados en mezcal artesanal y ancestral de Puebla.","Connect Puebla palenques with buyers, sommeliers and exporters interested in artisanal and ancestral mezcal from Puebla.") },
                ].map(tgt => (
                  <div key={tgt.label} className="pp-target">
                    <div className="pp-target-icon">{tgt.icon}</div>
                    <div className="pp-target-label">{tgt.label}</div>
                    <div className="pp-target-title">{tgt.title}</div>
                    <div className="pp-target-desc">{tgt.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── ESPECIES ── */}
          {activeTab === 'species' && (
            <div>
              <p className="pp-section-label">{t("Flora Endémica","Endemic Flora")}</p>
              <h2 className="pp-h2">{t("Especies","Species")} <em>{t("Silvestres","Wild")}</em></h2>
              <p className="pp-lead">{t("Las principales especies de agave silvestre documentadas en los palenques y ecosistemas del estado de Puebla.","The main wild agave species documented in the palenques and ecosystems of Puebla state.")}</p>
              <div className="pp-species-grid">
                {[
                  { local:'Papalometl', sci:'Agave potatorum', alt:t("Tobalá (Oaxaca)","Tobalá (Oaxaca)"), alt2:'Teometl', eco:t("Tehuacán, Mixteca","Tehuacán, Mixteca"), risk:'moderado', riskLabel:t("Moderado","Moderate"), use:t("Ancestral / Artesanal","Ancestral / Artisanal") },
                  { local:'Pichometl', sci:'Agave karwinskii', alt:'Bicuixe, Madrecuixe', alt2:'Cirial', eco:t("Tehuacán, Mixteca Baja","Tehuacán, Lower Mixteca"), risk:'estable', riskLabel:t("Estable","Stable"), use:t("Artesanal","Artisanal") },
                  { local:'Tepeztate', sci:'Agave marmorata', alt:'Cuixe', alt2:'Palote', eco:t("Tehuacán","Tehuacán"), risk:'alto', riskLabel:t("Alto","High"), use:t("Ancestral","Ancestral") },
                  { local:'Cupreata', sci:'Agave cupreata', alt:'Papalote', alt2:'Maguey Guerrero', eco:t("Sierra Norte, Mixteca Alta","Northern Sierra, High Mixteca"), risk:'moderado', riskLabel:t("Moderado","Moderate"), use:t("Ancestral / Artesanal","Ancestral / Artisanal") },
                  { local:'Nussaviorum', sci:'Agave nussaviorum', alt:'Tobalá chino', alt2:'Papalote blanco', eco:t("Valles Centrales","Central Valleys"), risk:'alto', riskLabel:t("Alto","High"), use:t("Ancestral","Ancestral") },
                  { local:'Potatorum', sci:'Agave potatorum', alt:'Tobalá', alt2:'Maguey de cerro', eco:t("Sierra Norte","Northern Sierra"), risk:'moderado', riskLabel:t("Moderado","Moderate"), use:t("Artesanal","Artisanal") },
                ].map(sp => (
                  <div key={sp.sci} className="pp-sp-card">
                    <div className="pp-sp-local">{sp.local}</div>
                    <div className="pp-sp-sci">{sp.sci}</div>
                    <div className="pp-sp-row"><span className="pp-sp-key">{t("También","Also")}</span><span className="pp-sp-val">{sp.alt}</span></div>
                    <div className="pp-sp-row"><span className="pp-sp-key">{t("Nombre local","Local name")}</span><span className="pp-sp-val">{sp.alt2}</span></div>
                    <div className="pp-sp-row"><span className="pp-sp-key">{t("Ecosistema","Ecosystem")}</span><span className="pp-sp-val">{sp.eco}</span></div>
                    <div className="pp-sp-row"><span className="pp-sp-key">{t("Riesgo","Risk")}</span><span className={`pp-risk ${sp.risk}`}>{sp.riskLabel}</span></div>
                    <div className="pp-sp-row"><span className="pp-sp-key">{t("Uso","Use")}</span><span className="pp-sp-val">{sp.use}</span></div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </main>

        {/* Footer */}
        <footer className="pp-footer">
          <div className="pp-footer-inner">
            <div className="pp-footer-links">
              <a href="/palenques" className="pp-footer-link primary">{t("← Todos los Palenques","← All Palenques")}</a>
              <a href="/silvestre" className="pp-footer-link secondary">{t("Agaves Silvestres","Wild Agaves")}</a>
              <a href="/guardianes" className="pp-footer-link secondary">{t("Guardianes del Agave","Agave Guardians")}</a>
            </div>
            <p className="pp-editorial">{t("Datos verificados por el equipo editorial de 3deMayo · Nov 2026","Data verified by the 3deMayo editorial team · Nov 2026")}</p>
          </div>
        </footer>

      </div>
    </>
  )
}
