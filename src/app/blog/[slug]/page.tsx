import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { getPost, getPostSlugs, formatPostDate, SITE_URL } from '@/lib/blog'

export const dynamicParams = false

export function generateStaticParams() {
  return getPostSlugs().map((slug) => ({ slug }))
}

type PageProps = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) return {}
  const url = `${SITE_URL}/blog/${post.slug}/`
  return {
    title: post.seoTitle,
    description: post.description,
    keywords: post.keywords,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      url,
      title: post.seoTitle,
      description: post.description,
      publishedTime: post.date,
      modifiedTime: post.updated,
      siteName: '22-Automations',
    },
  }
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) notFound()

  const url = `${SITE_URL}/blog/${post.slug}/`
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.updated,
    mainEntityOfPage: url,
    author: { '@type': 'Organization', name: '22-Automations', url: SITE_URL },
    publisher: { '@type': 'Organization', name: '22-Automations', url: SITE_URL },
    ...(post.about.length > 0 ? { about: post.about } : {}),
    ...(post.keywords.length > 0 ? { keywords: post.keywords.join(', ') } : {}),
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-background/80 flex flex-col font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleSchema).replace(/</g, '\\u003c'),
        }}
      />
      <Navbar />

      <article className="pt-32 pb-24 px-6 flex-1">
        <div className="container mx-auto max-w-3xl">
          <Link href="/blog/" className="text-sm text-primary hover:underline">
            &larr; All articles
          </Link>
          <h1 className="mt-6 text-3xl md:text-4xl lg:text-5xl font-bold leading-tight text-white">
            {post.title}
          </h1>
          <p className="mt-4 text-sm text-muted-foreground">
            By the 22-Automations engineering team &middot;{' '}
            <time dateTime={post.date}>{formatPostDate(post.date)}</time>
            {post.updated !== post.date && (
              <>
                {' '}&middot; Updated <time dateTime={post.updated}>{formatPostDate(post.updated)}</time>
              </>
            )}
          </p>

          <div
            className="blog-content mt-10"
            dangerouslySetInnerHTML={{ __html: post.html }}
          />

          <div className="mt-16 rounded-xl border border-primary/40 bg-card/60 p-8 text-center">
            <h2 className="text-2xl font-bold text-white">Talk to an engineer</h2>
            <p className="mt-3 text-muted-foreground">
              Tell us about your bays, doors or robot cells and we&apos;ll scope the right setup.
            </p>
            <Link
              href="/contact/"
              className="mt-6 inline-block rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
            >
              Contact the engineering desk
            </Link>
          </div>
        </div>
      </article>

      <Footer />
    </div>
  )
}
