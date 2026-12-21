import Form from "./Form"
export const metadata = { title: "Reclamar mi palenque | 3deMayo", robots: { index: false } }
export default function Page({ searchParams }: { searchParams: { palenque?: string } }) {
  const slug = typeof searchParams.palenque === "string" && /^[a-z0-9-]{1,120}$/.test(searchParams.palenque) ? searchParams.palenque : ""
  return <Form slug={slug} />
}
