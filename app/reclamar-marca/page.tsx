import Form from "./Form"
export const metadata = { title: "Reclamar mi marca | 3deMayo", robots: { index: false } }
export default async function Page({ searchParams: sp }: { searchParams: Promise<{ marca?: string }> }) {
  const searchParams = await sp
  const slug = typeof searchParams.marca === "string" && /^[a-z0-9-]{1,80}$/.test(searchParams.marca) ? searchParams.marca : ""
  return <Form slug={slug} />
}
