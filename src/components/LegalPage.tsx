import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import type { ReactNode } from 'react'

export const LEGAL_EMAIL = 'ashutoshmodh@22automations.ca'
export const LEGAL_UPDATED = 'November 29, 2026'

export default function LegalPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-background/80 flex flex-col font-sans">
      <Navbar />
      <main className="flex-1 pt-32 pb-20 px-6">
        <article className="container mx-auto max-w-3xl">
          <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-4">Last updated: {LEGAL_UPDATED}</p>
          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            <span className="text-gradient">{title}</span>
          </h1>
          <p className="text-lg text-muted-foreground mb-12 leading-relaxed">{intro}</p>
          <div className="legal-content space-y-10 text-muted-foreground leading-relaxed">{children}</div>
        </article>
      </main>
      <Footer />
    </div>
  )
}

export function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl font-bold text-white mb-4">{heading}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  )
}
