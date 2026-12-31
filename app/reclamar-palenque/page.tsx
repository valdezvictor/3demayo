import Form from "./Form"
export const metadata = { title: "Reclamar mi palenque | 3deMayo", robots: { index: false } }
export default async function Page({ searchParams: sp }: { searchParams: Promise<{ palenque?: string }> }) {
  const searchParams = await sp
  const slug = typeof searchParams.palenque === "string" && /^[a-z0-9-]{1,120}$/.test(searchParams.palenque) ? searchParams.palenque : ""
  return <Form slug={slug} />
}
