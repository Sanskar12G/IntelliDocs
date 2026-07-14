import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import Link from 'next/link'
import { FileText } from 'lucide-react'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'IntelliDocs for Instant Document Q&A',
  description:
    'Upload a PDF and start asking questions instantly with a modern AI-powered PDF chat experience.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <a className="skip-link" href="#main">
          Skip to content
        </a>

        <header className="site-header">
          <div className="container header-inner">
            <Link href="/" className="brand">
              <span className="brand-mark">
                <FileText size={20} aria-hidden="true" />
              </span>
              IntelliDocs
            </Link>

            <nav className="site-nav" aria-label="Primary navigation">
              <Link href="/">Home</Link>
              <Link href="/chat">Chat</Link>
            </nav>
          </div>
        </header>

        <main id="main">{children}</main>

        <footer className="site-footer">
          <div className="container footer-grid">
            <p style={{ margin: 0, fontWeight: 800 }}>IntelliDocs</p>
            <nav className="site-nav" aria-label="Footer navigation">
              <Link href="/">Home</Link>
              <Link href="/chat">Chat</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  )
}