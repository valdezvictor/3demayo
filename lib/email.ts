// Sends mail through Amazon SES (same setup as 24dejulio: region us-west-1, instance role credentials).
// MAIL_FROM must be a verified SES identity. Nothing here logs addresses or link contents.
import { SESClient, SendEmailCommand, SendRawEmailCommand } from "@aws-sdk/client-ses"

export function mailConfigured(): boolean { return Boolean(process.env.MAIL_FROM) }

export async function sendMail(to: string, subject: string, html: string, text: string, replyTo?: string): Promise<void> {
  const from = process.env.MAIL_FROM
  if (!from) throw new Error("MAIL_FROM is not set")
  const client = new SESClient({ region: process.env.AWS_SES_REGION || "us-west-1" })
  await client.send(new SendEmailCommand({
    Source: from,
    Destination: { ToAddresses: [to] },
    ...(replyTo ? { ReplyToAddresses: [replyTo] } : {}),
    Message: { Subject: { Data: subject, Charset: "UTF-8" }, Body: { Html: { Data: html, Charset: "UTF-8" }, Text: { Data: text, Charset: "UTF-8" } } },
  }))
}

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64").replace(/.{76}(?=.)/g, "$&\r\n")
const clean = (s: string) => s.replace(/[\r\n]+/g, " ").trim()
/** Bulk/newsletter mail with List-Unsubscribe headers (so Gmail and Apple Mail show an Unsubscribe button).
 *  Returns "headers" when the headers went out, or "plain" when the server role may not send raw mail and it fell back to a normal message. */
export async function sendBulkMail(to: string, subject: string, html: string, text: string, unsubUrl: string, replyTo?: string): Promise<"headers" | "plain"> {
  const from = process.env.MAIL_FROM
  if (!from) throw new Error("MAIL_FROM is not set")
  const boundary = `dm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`
  const lines = [
    `From: ${clean(from)}`, `To: ${clean(to)}`, ...(replyTo ? [`Reply-To: ${clean(replyTo)}`] : []),
    `Subject: =?UTF-8?B?${Buffer.from(clean(subject), "utf8").toString("base64")}?=`,
    "MIME-Version: 1.0",
    `List-Unsubscribe: <${clean(unsubUrl)}>`, "List-Unsubscribe-Post: List-Unsubscribe=One-Click",
    `Content-Type: multipart/alternative; boundary="${boundary}"`, "",
    `--${boundary}`, 'Content-Type: text/plain; charset="UTF-8"', "Content-Transfer-Encoding: base64", "", b64(text),
    `--${boundary}`, 'Content-Type: text/html; charset="UTF-8"', "Content-Transfer-Encoding: base64", "", b64(html),
    `--${boundary}--`, "",
  ]
  const client = new SESClient({ region: process.env.AWS_SES_REGION || "us-west-1" })
  try {
    await client.send(new SendRawEmailCommand({ Source: from, Destinations: [to], RawMessage: { Data: Buffer.from(lines.join("\r\n"), "utf8") } }))
    return "headers"
  } catch (e: any) {
    if (e?.name === "AccessDenied" || e?.name === "AccessDeniedException") { await sendMail(to, subject, html, text, replyTo); return "plain" }
    throw e
  }
}
