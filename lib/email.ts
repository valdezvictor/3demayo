// Sends mail through Amazon SES (same setup as 24dejulio: region us-west-1, instance role credentials).
// MAIL_FROM must be a verified SES identity. Nothing here logs addresses or link contents.
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses"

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
