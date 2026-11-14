"use client"

import { useState } from "react"
import Link from "next/link"
import { useLang } from "../components/LangContext"

export default function Documental() {
  const [email, setEmail] = useState("")
  const [submitted, setSubmitted] = useState(false)
  const { t } = useLang()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitted(true)
  }

  return (
    <div className="min-h-screen bg-[#080808] text-stone-200 pt-24">
      <div className="relative min-h-[70vh] flex items-end border-b border-[#262626] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/70 to-transparent z-10 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-br from-amber-900/20 via-stone-900/40 to-[#080808] pointer-events-none" />
        <div className="absolute inset-0 opacity-10 pointer-events-none" style={{backgroundImage:"radial-gradient(ellipse at 30% 50%, #c29418 0%, transparent 60%), radial-gradient(ellipse at 70% 80%, #8b5e3c 0%, transparent 50%)"}} />
        <div className="max-w-5xl mx-auto px-4 pb-16 relative z-20">
          <p className="text-amber-500 text-xs font-mono tracking-widest mb-4">
            {t("DOCUMENTAL · EN PRODUCCIÓN", "DOCUMENTARY · IN PRODUCTION")}
          </p>
          <h1 className="text-5xl md:text-7xl font-serif font-bold text-stone-100 mb-4 leading-tight">
            {t("Las Hijas", "The Daughters")}<br />
            <span className="text-amber-400">{t("del Maguey", "of the Maguey")}</span>
          </h1>
          <p className="text-stone-400 text-lg max-w-xl">
            {t("Un documental sobre las mujeres que preservan el mezcal ancestral de Puebla.", "A documentary about the women who preserve the ancestral mezcal of Puebla.")}
          </p>
        </div>
      </div>

      <div className="border-b border-[#262626] bg-[#0a0a0a]">
        <div className="max-w-5xl mx-auto px-4 py-16 grid md:grid-cols-2 gap-12">
          <div>
            <h2 className="text-2xl font-serif font-bold text-stone-100 mb-6">{t("El Proyecto", "The Project")}</h2>
            <div className="space-y-5 text-stone-400 leading-relaxed">
              <p>{t("Durante décadas, las maestras mezcaleras de la Sierra Mixteca de Puebla han destilado en silencio. Sus nombres no aparecen en los directorios internacionales. Sus técnicas no se enseñan en las escuelas de enología. Su conocimiento vive únicamente en la memoria de sus hijas.", "For decades, the maestras mezcaleras of Puebla's Sierra Mixteca have distilled in silence. Their names do not appear in international directories. Their techniques are not taught in enology schools. Their knowledge lives only in the memory of their daughters.")}</p>
              <p>{t("Este documental sigue a siete mujeres de la Sierra Mixteca — las fundadoras del colectivo Las Hijas del Maguey — a través de un ciclo completo de producción: desde el corte del agave hasta las primeras gotas del destilado que salen de la olla de barro.", "This documentary follows seven women from the Sierra Mixteca — the founders of the Las Hijas del Maguey collective — through a complete production cycle: from the agave harvest to the first drops of distillate from the clay pot.")}</p>
              <p>{t("No es una historia de lucha. Es una historia de continuidad, de poder callado, de un conocimiento tan antiguo que no tiene nombre escrito.", "It is not a story of struggle. It is a story of continuity, of quiet power, of knowledge so ancient it has no written name.")}</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="border border-[#262626] bg-[#171717] p-6">
              <p className="text-stone-500 text-xs font-mono tracking-widest mb-2">{t("DIRECTORA", "DIRECTOR")}</p>
              <p className="text-stone-100 font-serif text-lg">Mariale Alejandra Ortiz</p>
              <p className="text-stone-500 text-sm mt-1">{t("Actriz · Comentarista · Productora", "Actress · Commentator · Producer")}</p>
            </div>
            <div className="border border-[#262626] bg-[#171717] p-6">
              <p className="text-stone-500 text-xs font-mono tracking-widest mb-2">{t("LOCACIÓN PRINCIPAL", "MAIN LOCATION")}</p>
              <p className="text-stone-100">Sierra Mixteca, Puebla — México</p>
              <p className="text-stone-500 text-sm mt-1">Tehuitzingo · Chiautla de Tapia · Piaxtla</p>
            </div>
            <div className="border border-[#262626] bg-[#171717] p-6">
              <p className="text-stone-500 text-xs font-mono tracking-widest mb-2">{t("ESTADO", "STATUS")}</p>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                <p className="text-amber-400">{t("En Producción", "In Production")}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-b border-[#262626]">
        <div className="max-w-5xl mx-auto px-4 py-14">
          <div className="border border-amber-500/20 bg-amber-500/5 p-8 md:p-10 max-w-2xl">
            <h2 className="text-xl font-serif font-bold text-stone-100 mb-4">{t("Por Qué Vive Aquí", "Why It Lives Here")}</h2>
            <p className="text-stone-400 leading-relaxed mb-4">{t("Este documental no vive en YouTube junto a videos de gatos. Vive dentro del registro — la referencia definitiva para cualquiera que tome en serio el mezcal.", "This documentary does not live on YouTube alongside cat videos. It lives inside the registry — the definitive reference for anyone who takes mezcal seriously.")}</p>
            <p className="text-stone-400 leading-relaxed">{t("Cada palenque que aparece en el documental tendrá su perfil completo aquí. Cada maestra mezcalera será directamente linkeable. La historia y los datos se vuelven inseparables.", "Every palenque that appears in the documentary will have its full profile here. Every maestra mezcalera will be directly linkable. The story and the data become inseparable.")}</p>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-16 text-center">
        <p className="text-stone-600 text-xs font-mono tracking-widest mb-4">{t("ACTUALIZACIONES", "UPDATES")}</p>
        <h2 className="text-3xl font-serif font-bold text-stone-100 mb-4">{t("Sé el Primero en Saberlo", "Be the First to Know")}</h2>
        <p className="text-stone-400 mb-8 max-w-lg mx-auto">{t("Te notificamos cuando el documental esté disponible y cuando nuevas maestras sean agregadas al registro.", "We'll notify you when the documentary is available and when new maestras are added to the registry.")}</p>
        {submitted ? (
          <div className="border border-amber-500/40 bg-amber-500/5 px-8 py-6 inline-block">
            <p className="text-amber-400 font-medium">✦ {t("Registrado", "Registered")}</p>
            <p className="text-stone-400 text-sm mt-1">{t("Te avisamos cuando haya novedades.", "We'll notify you when there are updates.")}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder={t("tu@email.com", "your@email.com")} className="flex-1 bg-[#0a0a0a] border border-[#262626] px-4 py-3 text-stone-200 placeholder-stone-600 focus:border-amber-500 outline-none text-sm" />
            <button type="submit" className="px-6 py-3 bg-amber-500 text-black font-medium hover:bg-amber-400 transition-colors text-sm whitespace-nowrap">{t("Notificarme", "Notify Me")}</button>
          </form>
        )}
        <div className="mt-10">
          <Link href="/maestras" className="text-amber-500 hover:text-amber-400 text-sm transition-colors">
            {t("Mientras tanto — conoce a las maestras mezcaleras →", "Meanwhile — meet the maestras mezcaleras →")}
          </Link>
        </div>
      </div>
    </div>
  )
}
