// Invitation templates for manual, personal outreach. Nothing here sends anything:
// the admin copies the text and sends it by hand from their own account.
export type Lang = "es" | "en"
export type Channel = "facebook" | "email"

export interface InviteInput {
  facilityName: string
  slug: string
  ownerName?: string | null
  hook?: string | null // one personal sentence in the invite's language
}

const SITE = "https://3demayo.com"

function firstName(owner?: string | null): string {
  const n = (owner || "").trim().split(/\s+/)[0]
  return n || ""
}

export function buildInvite(lang: Lang, channel: Channel, i: InviteInput): { subject?: string; body: string } {
  const url = `${SITE}/palenques/${i.slug}`
  const reg = `${SITE}/register`
  const hi = firstName(i.ownerName)
  const hook = (i.hook || "").trim()

  if (lang === "es") {
    if (channel === "facebook") {
      return {
        body:
`Hola${hi ? " " + hi : ""}, mucho gusto en conectarnos.${hook ? " " + hook : ""} Soy Victor de 3deMayo. Estamos armando un registro público de productores de mezcal y destilados de agave, y ya publicamos una ficha de ${i.facilityName}:
${url}

Si algo está incorrecto o quiere agregar su historia, fotos o contacto, puede enviarlo aquí: ${reg}
Es gratis y usted decide qué se muestra. Si prefiere que la quitemos o no le interesa, solo dígamelo y no le escribo más. ¡Gracias!`,
      }
    }
    return {
      subject: `Su ficha en 3deMayo: ${i.facilityName}`,
      body:
`Hola${hi ? " " + hi : ""},

${hook ? hook + "\n\n" : ""}Soy Victor Valdez, de 3deMayo.com, un registro público de productores de mezcal y destilados de agave. Ya publicamos una ficha de ${i.facilityName}:
${url}

Si algo está incorrecto, o si desea agregar su historia, fotos o datos de contacto, puede hacerlo aquí: ${reg}
Es gratis y usted decide qué información se muestra.

Le escribo personalmente. Si no le interesa o prefiere que retiremos la ficha, responda a este correo y no volveré a escribirle.

Saludos,
Victor Valdez
3deMayo.com`,
    }
  }

  if (channel === "facebook") {
    return {
      body:
`Hi${hi ? " " + hi : ""}, great to connect.${hook ? " " + hook : ""} I'm Victor from 3deMayo. We're building a public registry of mezcal and agave-spirit producers, and we've published a listing for ${i.facilityName}:
${url}

If anything is wrong, or you'd like to add your story, photos or contact info, you can send it here: ${reg}
It's free and you decide what's shown. If you'd rather we remove it or you're not interested, just tell me and I won't message again. Thank you!`,
    }
  }
  return {
    subject: `Your listing on 3deMayo: ${i.facilityName}`,
    body:
`Hi${hi ? " " + hi : ""},

${hook ? hook + "\n\n" : ""}I'm Victor Valdez from 3deMayo.com, a public registry of mezcal and agave-spirit producers. We've published a listing for ${i.facilityName}:
${url}

If anything is incorrect, or you'd like to add your story, photos or contact details, you can do that here: ${reg}
It's free, and you decide what information is shown.

I'm writing to you personally. If you're not interested or would like the listing removed, reply to this email and I won't contact you again.

Best,
Victor Valdez
3deMayo.com`,
  }
}
