import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Edna Viveros Méndez | Productora de Mezcal Artesanal — Agavesos | 3deMayo",
  description: "Edna Viveros Méndez, fundadora de Agavesos y Presidenta del Capítulo Puebla de Mujeres del Mezcal. Mezcal artesanal de Caltepec, Valle de Tehuacán, Puebla. Gran Medalla de Oro CMB 2026.",
  openGraph: {
    title: "Edna Viveros Méndez — Agavesos Mezcal Artesanal",
    description: "Fundadora de Agavesos. Presidenta, Capítulo Puebla — Mujeres del Mezcal. Gran Medalla de Oro, Concours Mondial de Bruxelles 2026.",
    images: ["/images/productores/edna-viveros-mendez-hero.jpg"],
  },
}

const expressions = [
  { name: "Agavesos Cimarrón", agave_es: "Cimarrón", agave_sci: "Agave angustifolia var.", abv: "51%", category: "Mezcal Artesanal", notes: "Lavanda, rosa, hoja de jitomate, pasto fresco, humo, mineralidad integrada", award: "Gran Medalla de Oro — CMB 2026", award_en: "Grand Gold Medal — Spirits Selection by Concours Mondial de Bruxelles 2026" },
  { name: "Agavesos Espadín", agave_es: "Espadín / Espadilla", agave_sci: "Agave angustifolia", abv: null, category: "Mezcal Artesanal", notes: "Agave cocido, frescura herbal, humo ligero, fruta y especias equilibradas", award: null, award_en: null },
  { name: "Agavesos Papalometl", agave_es: "Papalometl / Papalome", agave_sci: "Agave potatorum", abv: null, category: "Mezcal Artesanal", notes: "Floral, mineralidad cremosa, vegetal, miel sutil y tierra", award: null, award_en: null },
  { name: "Agavesos Pichomel", agave_es: "Pichomel / Pitzomel", agave_sci: "Agave marmorata", abv: null, category: "Mezcal Artesanal", notes: "Herbal intenso, agave tostado dulce, especias, final mineral", award: null, award_en: null },
  { name: "Agavesos Candelillo", agave_es: "Candelillo", agave_sci: "Agave kerchovei", abv: null, category: "Mezcal Artesanal", notes: "Terroso, mineral seco, vegetal verde, calor estructurado", award: null, award_en: null },
  { name: "Agavesos Espadín con Pechuga", agave_es: "Espadín — Destilado con Pechuga", agave_sci: "Agave angustifolia", abv: null, category: "Mezcal Artesanal", notes: "Fruta dulce-salada, especias cálidas, agave tostado, textura aterciopelada", award: null, award_en: null },
]

export default function EdnaViverosPage() {
  return (
    <main style={{ background: "#080808", minHeight: "100vh", color: "#e8e2d6" }}>
      <section style={{ position: "relative", width: "100%", height: "520px", overflow: "hidden" }}>
        <Image src="/images/productores/edna-viveros-mendez-hero.jpg" alt="Edna Viveros Méndez con Agavesos Cimarrón en el palenque de Caltepec, Puebla" fill style={{ objectFit: "cover", objectPosition: "center top" }} priority />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(8,8,8,0.1) 0%, rgba(8,8,8,0.7) 70%, rgba(8,8,8,1) 100%)" }} />
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "2rem 2rem 2.5rem" }}>
          <div style={{ maxWidth: 800, margin: "0 auto" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.75rem", flexWrap: "wrap" }}>
              <span style={{ background: "#c8832a", color: "white", fontSize: "0.72rem", fontWeight: 700, padding: "0.2rem 0.6rem", borderRadius: 4, letterSpacing: "0.08em", textTransform: "uppercase" }}>Productora</span>
              <span style={{ background: "#1f1208", border: "1px solid #c8832a", color: "#c8832a", fontSize: "0.72rem", fontWeight: 600, padding: "0.2rem 0.6rem", borderRadius: 4 }}>Caltepec, Puebla</span>
              <span style={{ background: "#1a1512", border: "1px solid #3a3028", color: "#9a9080", fontSize: "0.72rem", fontWeight: 500, padding: "0.2rem 0.6rem", borderRadius: 4 }}>Mezcal Artesanal</span>
            </div>
            <h1 style={{ fontSize: "2.25rem", fontWeight: 900, color: "#e8e2d6", lineHeight: 1.1, marginBottom: "0.4rem" }}>Edna Viveros Méndez</h1>
            <p style={{ color: "#c8832a", fontWeight: 600, fontSize: "1rem", marginBottom: "0.2rem" }}>Fundadora — Agavesos Mezcal Artesanal</p>
            <p style={{ color: "#9a9080", fontSize: "0.88rem" }}>Presidenta, Capítulo Puebla · Mujeres del Mezcal</p>
          </div>
        </div>
      </section>
      <section style={{ background: "#1f1208", borderTop: "1px solid #c8832a", borderBottom: "1px solid #3a3028", padding: "1rem 2rem" }}>
        <div style={{ maxWidth: 800, margin: "0 auto", display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <span style={{ fontSize: "1.5rem" }}>🏅</span>
          <div>
            <p style={{ color: "#c8832a", fontWeight: 700, fontSize: "0.95rem", marginBottom: "0.1rem" }}>Gran Medalla de Oro — Agavesos Cimarrón</p>
            <p style={{ color: "#9a9080", fontSize: "0.82rem" }}>Spirits Selection by Concours Mondial de Bruxelles 2026 · 51% ABV · Agave Cimarrón</p>
          </div>
        </div>
      </section>
      <section style={{ maxWidth: 800, margin: "0 auto", padding: "3rem 2rem" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#e8e2d6", marginBottom: "1.25rem", paddingBottom: "0.5rem", borderBottom: "1px solid #2a2720" }}>La Productora</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem", color: "#b8b0a0", lineHeight: 1.75, fontSize: "0.97rem", marginBottom: "2rem" }}>
          <p>Edna Viveros Méndez es abogada de formación y productora de mezcal artesanal por convicción. Oriunda de Puebla, encontró en las tradiciones mezcaleras de su familia un legado que merecía ser preservado y compartido. Así nació <strong style={{ color: "#e8e2d6" }}>Agavesos</strong> — una marca que lleva en su nombre la memoria de los besos con sabor a México.</p>
          <p>El proyecto hunde sus raíces en <strong style={{ color: "#e8e2d6" }}>Caltepec</strong>, municipio del Valle de Tehuacán en la Sierra Negra poblana, territorio donde convergen cinco variedades de agave silvestre poco conocidas fuera de la región: Cimarrón, Papalometl, Pichomel, Candelillo y Jabalí. La producción se realiza en pequeños lotes con métodos artesanales, respetando los tiempos del maguey y el conocimiento colectivo de las familias productoras.</p>
          <p>En 2026, el <strong style={{ color: "#c8832a" }}>Agavesos Cimarrón</strong> obtuvo la <strong style={{ color: "#c8832a" }}>Gran Medalla de Oro</strong> en la Spirits Selection by Concours Mondial de Bruxelles — el reconocimiento internacional más alto de la competencia — posicionando a Puebla y a las mujeres productoras en el mapa global de los destilados de agave.</p>
          <p>Como <strong style={{ color: "#e8e2d6" }}>Presidenta del Capítulo Puebla de Mujeres del Mezcal</strong>, Edna trabaja para que las mujeres que participan en la producción — en la fermentación, en los cortes, en la comercialización — sean reconocidas con la misma visibilidad que los maestros mezcaleros que figuran en las etiquetas.</p>
        </div>
        <div style={{ background: "#111", border: "1px solid #2a2720", borderRadius: 12, padding: "1.5rem", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
          {[{ label: "Origen", value: "Caltepec, Puebla" }, { label: "Región", value: "Valle de Tehuacán" }, { label: "Categoría NOM-070", value: "Mezcal Artesanal" }, { label: "Expresiones documentadas", value: "6" }, { label: "Distinción internacional", value: "Gran Medalla de Oro CMB 2026" }, { label: "Cargo gremial", value: "Presidenta Capítulo Puebla, Mujeres del Mezcal" }].map((item) => (
            <div key={item.label}>
              <p style={{ color: "#6b6358", fontSize: "0.75rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.25rem" }}>{item.label}</p>
              <p style={{ color: "#e8e2d6", fontSize: "0.9rem", fontWeight: 600 }}>{item.value}</p>
            </div>
          ))}
        </div>
      </section>
      <section style={{ maxWidth: 800, margin: "0 auto", padding: "0 2rem 4rem" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#e8e2d6", marginBottom: "1.5rem", paddingBottom: "0.5rem", borderBottom: "1px solid #2a2720" }}>Expresiones Agavesos</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {expressions.map((exp) => (
            <div key={exp.name} style={{ background: "#111", border: exp.award ? "1px solid #c8832a" : "1px solid #2a2720", borderRadius: 12, padding: "1.25rem 1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", flexWrap: "wrap", marginBottom: "0.6rem" }}>
                <div>
                  <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#e8e2d6", marginBottom: "0.2rem" }}>{exp.name}</h3>
                  <p style={{ color: "#c8832a", fontSize: "0.82rem", fontWeight: 600 }}>{exp.agave_es}</p>
                  <p style={{ color: "#6b6358", fontSize: "0.75rem", fontStyle: "italic" }}>{exp.agave_sci}</p>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.3rem" }}>
                  {exp.abv && <span style={{ background: "#1f1208", border: "1px solid #c8832a", color: "#c8832a", fontSize: "0.78rem", fontWeight: 700, padding: "0.2rem 0.5rem", borderRadius: 4 }}>{exp.abv}</span>}
                  <span style={{ background: "#1a1512", color: "#9a9080", fontSize: "0.72rem", padding: "0.2rem 0.5rem", borderRadius: 4 }}>{exp.category}</span>
                </div>
              </div>
              <p style={{ color: "#9a9080", fontSize: "0.85rem", lineHeight: 1.6, marginBottom: exp.award ? "0.75rem" : 0 }}>{exp.notes}</p>
              {exp.award && (
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", paddingTop: "0.75rem", borderTop: "1px solid #2a2720" }}>
                  <span style={{ fontSize: "1rem" }}>🏅</span>
                  <div>
                    <p style={{ color: "#c8832a", fontSize: "0.82rem", fontWeight: 700 }}>{exp.award}</p>
                    <p style={{ color: "#6b6358", fontSize: "0.75rem" }}>{exp.award_en}</p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
      <section style={{ maxWidth: 800, margin: "0 auto", padding: "0 2rem 4rem" }}>
        <Link href="/productores" style={{ color: "#6b6358", fontSize: "0.88rem", textDecoration: "none" }}>← Todos los productores</Link>
      </section>
    </main>
  )
}
