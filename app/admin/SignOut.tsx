"use client"
export default function SignOut() {
  async function out() { try { await fetch("/api/admin/auth", { method: "DELETE" }) } finally { window.location.href = "/admin" } }
  return <button onClick={out} style={{ background: "none", border: "1px solid #2a2a2a", color: "#9a9080", fontSize: "0.78rem", padding: "0.4rem 0.8rem", borderRadius: 6, cursor: "pointer", marginBottom: "0.9rem", width: "100%", textAlign: "left" }}>Sign out</button>
}
