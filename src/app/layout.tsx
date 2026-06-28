import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentAdmin } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "LFG CRM",
  description: "CRM license management for MT5 bots"
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await getCurrentAdmin();

  return (
    <html lang="en">
      <body>
        {session ? (
          <div className="app-frame">
            <aside className="sidebar">
              <Link className="brand" href="/">
                <span className="brand-mark">L</span>
                <span>
                  LFG CRM
                  <small>License Command</small>
                </span>
              </Link>
              <div className="sidebar-section">
                <span className="section-label">Workspace</span>
                <nav className="nav">
                  <Link href="/">Dashboard</Link>
                  <Link href="/products">Products</Link>
                  <Link href="/agents">Agents</Link>
                  <Link href="/clients">Clients</Link>
                  <Link href="/licenses">Licenses</Link>
                  <Link href="/orders">Orders</Link>
                </nav>
              </div>
              <div className="sidebar-card">
                <span>EA Gateway</span>
                <strong>MT5 license API</strong>
                <small>/api/license/NIGHTFURY</small>
              </div>
            </aside>
            <div className="workspace">
              <header className="topbar">
                <div>
                  <span className="eyebrow">LFG Operations</span>
                  <strong>CRM Control Room</strong>
                </div>
                <form action="/api/auth/logout" method="post">
                  <button className="ghost-button" type="submit">
                    Sign out
                  </button>
                </form>
              </header>
              <main className="content">{children}</main>
            </div>
          </div>
        ) : (
          <div className="auth-shell">
            <header className="auth-topbar">
              <Link className="brand" href="/login">
                <span className="brand-mark">L</span>
                <span>
                  LFG CRM
                  <small>License Command</small>
                </span>
              </Link>
              <span>Secure admin access</span>
            </header>
            <main className="content">{children}</main>
          </div>
        )}
      </body>
    </html>
  );
}
