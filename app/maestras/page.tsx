"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useLang } from "../components/LangContext"

interface Palenque {
  id: number
  slug: string
  palenque_name: string
  maestro_name: string
  maestro_title: string
  municipality: string
  state: string
  altitude_m: number
  founded_year: number
  description_es: string
  description_en?: string
  agave_species: string[]
  production_method: string
  is_verified: boolean
  region_name?: string
}

export default function MaestrasPage() {
  const [maestras, setMaestras] = useState<Palenque[]>([])
  const [loading, setLoading] = useState(true)
  const { t } = useLang()

  useEffect(() => {
    fetch("/api/palenques?maestra=true")
      .then(r => r.json())
      .then(data => {
        setMaestras(data.items || [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const pueblaMaestras = maestras.filter(m => m.state === "Puebla")
  const otherMaestras = maestras.filter(m => m.state !== "Puebla")

  return (
    <div className="min-h-screen bg-[#080808] text-stone-200 pt-24">
      {/* Hero */}
      <div className="relative border-b border-[#262626] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-amber-500/5 to-transparent pointer-events-none" />
        <div className="max-w-5xl mx-auto px-4 py-20 relative">
          <p className="text-amber-500 text-xs font-mono tracking-widest mb-6">
            {t("✦ REGISTRO · MAESTRAS MEZCALERAS", "✦ REGISTRY · MAESTRA MEZCALERAS")}
          </p>
          <h1 className="text-5xl md:text-6xl font-serif font-bold text-stone-100 mb-6 leading-tight">
            {t("Las Guardianas", "The Guardians")}<br />{t("del Maguey", "of the Maguey")}
          </h1>
          <p className="text-stone-400 text-lg md:text-xl leading-relaxed max-w-2xl">
            {t(
              "Las mujeres que custodian el conocimiento ancestral de la destilación del mezcal. Generaciones de sabiduría transmitida por la palabra y el instinto — no por manuales de laboratorio.",
              "The women who safeguard the ancestral knowledge of mezcal distillation. Generations of wisdom passed down by word and instinct — not by laboratory manuals."
            )}
          </p>
        </div>
      </div>

      {/* The story */}
      <div className="border-b border-[#262626] bg-[#0a0a0a]">
        <div className="max-w-5xl mx-auto px-4 py-14 grid md:grid-cols-2 gap-12">
          <div>
            <h2 className="text-2xl font-serif font-bold text-stone-100 mb-4">
              {t("Una Tradición Invisible", "An Invisible Tradition")}
            </h2>
            <p className="text-stone-400 leading-relaxed mb-4">
              {t(
                "Durante siglos, las mujeres de la Sierra Mixteca de Puebla han sido las custodias silenciosas del mezcal ancestral. Mientras los directorios internacionales registran nombres masculinos, las maestras mezcaleras han continuado destilando en sus hogares, transmitiendo técnicas milenarias de madre a hija.",
                "For centuries, the women of Puebla's Sierra Mixteca have been the silent custodians of ancestral mezcal. While international directories list masculine names, the maestras mezcaleras have continued distilling in their homes, passing down millennial techniques from mother to daughter."
              )}
            </p>
            <p className="text-stone-400 leading-relaxed">
              {t(
                "3 de Mayo existe para hacer visible lo invisible. Este registro es el primer directorio abierto dedicado a las maestras mezcaleras de México — comenzando con las mujeres de Puebla.",
                "3 de Mayo exists to make the invisible visible. This registry is the first open directory dedicated to maestras mezcaleras of Mexico — beginning with the women of Puebla."
              )}
            </p>
          </div>
          <div className="space-y-6">
            <div className="border border-[#262626] bg-[#171717] p-6">
              <p className="text-3xl font-serif font-bold text-amber-400 mb-1">
                {loading ? "—" : maestras.length}
              </p>
              <p className="text-stone-500 text-sm">{t("Maestras Mezcaleras en el Registro", "Maestras Mezcaleras in Registry")}</p>
            </div>
            <div className="border border-[#262626] bg-[#171717] p-6">
              <p className="text-3xl font-serif font-bold text-amber-400 mb-1">
                {loading ? "—" : pueblaMaestras.length}
              </p>
              <p className="text-stone-500 text-sm">{t("Productoras de Puebla · Sierra Mixteca", "Producers from Puebla · Sierra Mixteca")}</p>
            </div>
            <div className="border border-[#262626] bg-[#171717] p-6">
              <p className="text-3xl font-serif font-bold text-amber-400 mb-1">4</p>
              <p className="text-stone-500 text-sm">{t("Generaciones de Conocimiento Preservado", "Generations of Preserved Knowledge")}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Las Hijas del Maguey feature */}
      <div className="border-b border-[#262626]">
        <div className="max-w-5xl mx-auto px-4 py-14">
          <div className="border border-amber-500/30 bg-amber-500/5 p-8 md:p-10">
            <p className="text-amber-500 text-xs font-mono tracking-widest mb-4">
              {t("✦ COLECTIVO DESTACADO", "✦ FEATURED COLLECTIVE")}
            </p>
            <h2 className="text-3xl font-serif font-bold text-stone-100 mb-4">Las Hijas del Maguey</h2>
            <p className="text-stone-300 text-lg leading-relaxed mb-4">
              <em>Mujeres del Agave del Estado de Puebla</em>
            </p>
            <p className="text-stone-400 leading-relaxed mb-6 max-w-2xl">
              {t(
                "El primer proyecto de mezcal de autoría colectiva femenina certificado en el estado de Puebla. Fundado en 2018 por siete productoras de la Sierra Mixteca, Las Hijas del Maguey representa la convergencia de la tradición ancestral y la organización contemporánea.",
                "The first collectively female-authored mezcal project certified in Puebla state. Founded in 2018 by seven producers from the Sierra Mixteca, Las Hijas del Maguey represents the convergence of ancestral tradition and contemporary organization."
              )}
            </p>
            <p className="text-stone-400 leading-relaxed max-w-2xl">
              {t(
                "Su mezcal no es sólo una bebida — es un acto político de visibilidad, una declaración de que el conocimiento más antiguo de esta tierra pertenece a las manos que lo han cuidado durante generaciones.",
                "Their mezcal is not just a drink — it is a political act of visibility, a declaration that the oldest knowledge of this land belongs to the hands that have cared for it across generations."
              )}
            </p>
            <div className="mt-6">
              <Link href="/palenques/palenque-hijas-maguey-puebla" className="inline-flex items-center gap-2 text-amber-500 hover:text-amber-400 transition-colors text-sm font-medium">
                {t("Ver su registro completo →", "View full registry →")}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {pueblaMaestras.length > 0 && (
        <div className="border-b border-[#262626]">
          <div className="max-w-5xl mx-auto px-4 py-14">
            <div className="flex items-end justify-between mb-8">
              <div>
                <p className="text-amber-500 text-xs font-mono tracking-widest mb-2">SIERRA MIXTECA · PUEBLA</p>
                <h2 className="text-3xl font-serif font-bold text-stone-100">
                  {t("Maestras de Puebla", "Maestras of Puebla")}
                </h2>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {pueblaMaestras.map(m => (<MaestraCard key={m.slug} maestra={m} />))}
            </div>
          </div>
        </div>
      )}

      {otherMaestras.length > 0 && (
        <div className="border-b border-[#262626] bg-[#0a0a0a]">
          <div className="max-w-5xl mx-auto px-4 py-14">
            <div className="mb-8">
              <p className="text-stone-600 text-xs font-mono tracking-widest mb-2">
                {t("OTROS ESTADOS", "OTHER STATES")}
              </p>
              <h2 className="text-3xl font-serif font-bold text-stone-100">
                {t("Maestras del Registro Nacional", "Maestras of the National Registry")}
              </h2>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {otherMaestras.map(m => (<MaestraCard key={m.slug} maestra={m} />))}
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div className="max-w-5xl mx-auto px-4 py-20 flex justify-center">
          <p className="text-stone-600 text-sm font-mono animate-pulse">
            {t("CARGANDO REGISTRO...", "LOADING REGISTRY...")}
          </p>
        </div>
      )}

      <div className="max-w-5xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-serif font-bold text-stone-200 mb-4">
          {t("¿Eres Maestra Mezcalera?", "Are You a Maestra Mezcalera?")}
        </h2>
        <p className="text-stone-400 mb-8 max-w-xl mx-auto">
          {t(
            "Este registro está construido para las mujeres que hacen el mezcal. Si produces mezcal ancestral o artesanal y quieres que tu palenque aparezca aquí, contáctanos directamente.",
            "This registry is built for the women who make mezcal. If you produce ancestral or artisanal mezcal and want your palenque to appear here, contact us directly."
          )}
        </p>
        <a href="mailto:registro@3demayo.com" className="inline-flex items-center gap-2 px-6 py-3 border border-amber-500 text-amber-500 hover:bg-amber-500 hover:text-black transition-all text-sm font-medium">
          {t("Registrar mi Palenque", "Register My Palenque")}
        </a>
      </div>
    </div>
  )
}

function MaestraCard({ maestra }: { maestra: Palenque }) {
  const { t } = useLang()
  return (
    <Link href={`/palenques/${maestra.slug}`} className="block border border-[#262626] bg-[#0a0a0a] hover:border-amber-500/40 hover:bg-[#0f0f0f] transition-all p-6">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-amber-500 text-xs">✦</span>
        <span className="text-amber-500 text-xs font-mono tracking-widest">MAESTRA MEZCALERA</span>
      </div>
      <h3 className="text-lg font-serif font-bold text-stone-100 mb-1">{maestra.palenque_name}</h3>
      <p className="text-amber-400 text-sm mb-1">{maestra.maestro_name}</p>
      <p className="text-stone-500 text-xs mb-4">
        {maestra.municipality} · {maestra.state}
        {maestra.altitude_m ? ` · ${maestra.altitude_m.toLocaleString()} m` : ""}
      </p>
      <p className="text-stone-400 text-sm leading-relaxed line-clamp-3 mb-4">
        {t(maestra.description_es, maestra.description_en || maestra.description_es)}
      </p>
      {maestra.agave_species?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {maestra.agave_species.slice(0, 3).map(sp => (
            <span key={sp} className="px-2 py-0.5 border border-[#262626] text-stone-500 text-xs rounded-sm">{sp}</span>
          ))}
        </div>
      )}
      <p className="text-amber-500 text-xs mt-4">{t("Ver perfil completo →", "View full profile →")}</p>
    </Link>
  )
}
