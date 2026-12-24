import type { Metadata } from "next"
import Link from "next/link"
import { adminConfigured, isAdminAuthed } from "@/lib/adminAuth"
import AdminLoginInline from "./login-inline"
import SignOut from "./SignOut"

export const metadata: Metadata = {
  title: "3deMayo Admin",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!adminConfigured()) {
    return (
      <div style={{ minHeight: "100vh", background: "#080808", color: "#9a9080", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
        <p style={{ maxWidth: 420, fontSize: "0.9rem", lineHeight: 1.6 }}>
          Admin is locked. ADMIN_PASSWORD and ADMIN_SESSION_SECRET (at least 32 characters) must be set on the server.
        </p>
      </div>
    )
  }
  if (!isAdminAuthed()) {
    return <AdminLoginInline />
  }

  return (
    <div style={{ minHeight: "100vh", background: "#080808", display: "flex" }}>
      <aside style={{ width: 220, background: "#0f0f0f", borderRight: "1px solid #1a1a1a", padding: "calc(1.5rem + 64px) 0 1.5rem", flexShrink: 0, position: "relative" }}>
        <div style={{ padding: "0 1.25rem 1.5rem", borderBottom: "1px solid #1a1a1a", marginBottom: "1rem" }}>
          <p style={{ color: "#c8832a", fontWeight: 800, fontSize: "0.9rem", letterSpacing: "0.08em", textTransform: "uppercase" }}>3deMayo</p>
          <p style={{ color: "#4a4440", fontSize: "0.72rem", marginTop: "0.1rem" }}>Admin Panel</p>
        </div>
        <nav style={{ display: "flex", flexDirection: "column", gap: "0.15rem", padding: "0 0.75rem" }}>
          {[
            { href: "/admin", label: "Overview", icon: "📊" },
            { href: "/admin/articles", label: "Articles", icon: "📝" },
            { href: "/admin/productores", label: "Productores", icon: "🌵" },
            { href: "/admin/contacts", label: "Contacts", icon: "✉️" },
            { href: "/admin/research-leads", label: "Research Leads", icon: "🔎" },
            { href: "/admin/brands", label: "Brands", icon: "🏷️" },
            { href: "/admin/brand-contacts", label: "Brand Contacts", icon: "📇" },
            { href: "/admin/brand-claims", label: "Brand Claims", icon: "✅" },
            { href: "/admin/members", label: "Members", icon: "👥" },
            { href: "/admin/send-newsletter", label: "Newsletter", icon: "📰" },
            { href: "/admin/seo", label: "SEO Overview", icon: "📊" },
          ].map((item) => (
            <Link key={item.href} href={item.href} style={{
              display: "flex", alignItems: "center", gap: "0.6rem",
              padding: "0.6rem 0.75rem", borderRadius: 8, color: "#9a9080",
              fontSize: "0.88rem", textDecoration: "none",
            }}>
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div style={{ position: "absolute", bottom: "1.5rem", left: 0, width: 220, padding: "0 1.25rem" }}>
          <SignOut />
          <Link href="/" style={{ color: "#4a4440", fontSize: "0.78rem", textDecoration: "none" }}>← Back to site</Link>
        </div>
      </aside>
      <main style={{ flex: 1, padding: "calc(2rem + 64px) 2rem 2rem", overflowY: "auto" }}>
        {children}
      </main>
    </div>
  )
}
