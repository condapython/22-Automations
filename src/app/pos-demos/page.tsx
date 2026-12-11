import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'

export const metadata = {
  title: "PoS and Payment Terminal Demos | 22-Automations",
  description: "Try our point-of-sale live in your browser: cafe, car wash and tattoo studio demos taking cash, card, USDC and Pi, with rewards synced to Sellbird marketing."
}

const DEMOS = [
  { href: '/demos/cafe/', icon: '☕', title: 'Cafe', text: 'Counter and self-serve kiosk with tips, quick upsells, customer lookup and a customer-facing display.' },
  { href: '/demos/carwash/', icon: '🚗', title: 'Car wash', text: 'Wash packages and add-ons, licence plate lookup, monthly unlimited passes and member pass washes.' },
  { href: '/demos/tattoo/', icon: '🖋️', title: 'Tattoo studio', text: 'Booking deposits, hourly custom work, per-artist sales, aftercare upsells and gift cards.' },
  { href: '/demos/sellbird/', icon: '📣', title: 'POS + Sellbird marketing', text: 'See how a rewards signup at the counter becomes a Sellbird contact, and how automatic emails bring the customer back.' },
]

const FEATURES = [
  'Cash, card and crypto payments',
  'USDC (Solana) and Pi by QR code',
  'Rewards program, synced to Sellbird',
  'Counter mode and self-serve kiosk',
  'Daily sales reports for owners',
  'Products and settings management',
]

export default function PosDemos() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-background/80 flex flex-col font-sans">
      <Navbar />

      <section className="pt-32 pb-12 px-6">
        <div className="container mx-auto text-center">
          <Badge className="mb-8" variant="secondary">Live interactive demos</Badge>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
            <span className="text-gradient">PoS and Payment Terminal</span> Demos
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Try our point-of-sale in your browser. Ring up a sale, take cash, card, USDC or Pi by QR code, then let the customer join a rewards program. Pick a business type below.
          </p>
        </div>
      </section>

      <section className="pb-12 px-6">
        <div className="container mx-auto grid gap-6 sm:grid-cols-2 max-w-5xl">
          {DEMOS.map((d) => (
            <a key={d.href} href={d.href} className="group block">
              <Card className="h-full glass-effect tech-border transition-transform group-hover:-translate-y-1">
                <CardHeader>
                  <div className="text-4xl mb-2" aria-hidden="true">{d.icon}</div>
                  <CardTitle className="text-2xl">{d.title}</CardTitle>
                  <CardDescription className="text-base">{d.text}</CardDescription>
                </CardHeader>
                <CardContent>
                  <span className="inline-block rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground">
                    Open demo →
                  </span>
                </CardContent>
              </Card>
            </a>
          ))}
        </div>
      </section>

      <section className="pb-20 px-6">
        <div className="container mx-auto max-w-5xl glass-effect tech-border rounded-2xl p-8">
          <h2 className="text-2xl font-bold mb-4">What every demo includes</h2>
          <ul className="grid gap-2 sm:grid-cols-2 text-muted-foreground list-disc pl-5">
            {FEATURES.map((f) => <li key={f}>{f}</li>)}
          </ul>
          <p className="mt-6 text-sm text-muted-foreground">These are interactive demos with sample data. No real payments are taken.</p>
        </div>
      </section>

      <Footer />
    </div>
  )
}
