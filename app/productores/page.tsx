import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Productores de mezcal | 3deMayo",
  description: "Las personas detrás del mezcal artesanal: productoras y productores con perfil propio en 3deMayo.",
  alternates: { canonical: "https://3demayo.com/productores" },
}

// Add each new producer page here when it goes live.
const PRODUCERS = [
  {
    href: "/productores/edna-viveros-mendez",
    name: "Edna Viveros Méndez",
    role: "Fundadora de Agavesos · Presidenta, Capítulo Puebla de Mujeres del Mezcal",
    place: "Caltepec, Valle de Tehuacán, Puebla",
  },
]

export default function ProductoresPage() {
  return (
    <main style={{ background: "#080808", minHeight: "100vh", color: "#e8e2d6" }}>
      <section style={{ maxWidth: 800, margin: "0 auto", padding: "5rem 1.5rem 4rem" }}>
        <p style={{ color: "#c8832a", fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "0.75rem" }}>
          <Link href="/" style={{ color: "inherit" }}>3deMayo</Link> / Productores
        </p>
        <h1 style={{ fontSize: "2.25rem", fontWeight: 900, lineHeight: 1.1, marginBottom: "1rem" }}>Productores</h1>
        <p style={{ color: "#9a9080", fontSize: "1rem", lineHeight: 1.6, marginBottom: "2.5rem", maxWidth: 560 }}>
          Las personas detrás del mezcal artesanal. Cada perfil lo revisamos con la propia productora o productor antes de publicarlo.
        </p>
        <div style={{ display: "grid", gap: "1rem" }}>
          {PRODUCERS.map(p => (
            <Link key={p.href} href={p.href} style={{ display: "block", border: "1px solid #3a3028", borderRadius: 8, padding: "1.25rem 1.5rem", background: "#0f0c09", textDecoration: "none" }}>
              <h2 style={{ color: "#e8e2d6", fontSize: "1.25rem", fontWeight: 800, marginBottom: "0.35rem" }}>{p.name}</h2>
              <p style={{ color: "#c8832a", fontSize: "0.9rem", fontWeight: 600, marginBottom: "0.2rem" }}>{p.role}</p>
              <p style={{ color: "#9a9080", fontSize: "0.85rem" }}>{p.place}</p>
            </Link>
          ))}
        </div>
        <p style={{ color: "#9a9080", fontSize: "0.9rem", marginTop: "2.5rem" }}>
          ¿Produces mezcal? <Link href="/reclamar-palenque" style={{ color: "#c8832a" }}>Reclama tu palenque</Link> o <Link href="/reclamar-marca" style={{ color: "#c8832a" }}>tu marca</Link>.
        </p>
      </section>
    </main>
  )
}
