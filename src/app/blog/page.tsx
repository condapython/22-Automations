import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { getAllPosts, formatPostDate, SITE_URL } from '@/lib/blog'

export const metadata = {
  title: "Engineering Blog | 22-Automations",
  description: "Practical guides from 22-Automations on radar vehicle detection, car wash and fleet bay sensing, access control, robot arm AI training and predictive maintenance.",
  alternates: { canonical: `${SITE_URL}/blog/` },
}

export default function BlogIndex() {
  const posts = getAllPosts()

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-background/80 flex flex-col font-sans">
      <Navbar />

      <section className="pt-32 pb-12 px-6">
        <div className="container mx-auto text-center">
          <Badge className="mb-8" variant="secondary">
            Engineering Blog
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            <span className="text-gradient">Sensing &amp; Automation</span> Answers
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Straight answers from our engineers on radar detection, wash bay and fleet access, robot cells and predictive maintenance.
          </p>
        </div>
      </section>

      <section className="pb-24 px-6 flex-1">
        <div className="container mx-auto max-w-3xl">
          {posts.length === 0 ? (
            <p className="text-center text-muted-foreground">New articles are on the way.</p>
          ) : (
            <ul className="space-y-6">
              {posts.map((post) => (
                <li key={post.slug}>
                  <Link
                    href={`/blog/${post.slug}/`}
                    className="block rounded-xl border border-border bg-card/60 p-6 hover:border-primary/60 transition-colors"
                  >
                    <time dateTime={post.date} className="text-sm text-muted-foreground">
                      {formatPostDate(post.date)}
                    </time>
                    <h2 className="mt-2 text-xl md:text-2xl font-semibold text-white">{post.title}</h2>
                    <p className="mt-3 text-muted-foreground leading-relaxed">{post.description}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <Footer />
    </div>
  )
}
