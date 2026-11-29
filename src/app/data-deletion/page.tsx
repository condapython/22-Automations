import Link from 'next/link'
import LegalPage, { Section, LEGAL_EMAIL } from '@/components/LegalPage'

export const metadata = {
  title: 'Data Deletion Instructions | 22-Automations',
  description:
    'How to ask 22-Automations to delete the personal information we hold about you, including Instagram comments and messages.',
  alternates: { canonical: '/data-deletion/' },
}

export default function DataDeletion() {
  return (
    <LegalPage
      title="Data Deletion Instructions"
      intro="You can ask us to delete the personal information we hold about you at any time, including the Instagram comments and direct messages you sent to @22.automations. Here is how."
    >
      <Section heading="How to make a request">
        <ol className="list-decimal pl-6 space-y-3">
          <li>
            Email <a href={`mailto:${LEGAL_EMAIL}?subject=Data%20deletion%20request`} className="text-primary underline">{LEGAL_EMAIL}</a>{' '}
            with the subject <strong className="text-white">“Data deletion request”</strong>, or send a direct message to{' '}
            <strong className="text-white">@22.automations</strong> on Instagram saying <strong className="text-white">“Delete my data”</strong>.
          </li>
          <li>Tell us your Instagram username and/or the email address you used to contact us, so we can find your records.</li>
          <li>We confirm we received your request within 7 days.</li>
        </ol>
      </Section>

      <Section heading="What we delete">
        <p>
          Within 30 days of your request we delete your enquiry and lead records, your saved Instagram comments and direct
          messages, and your contact-form submissions from our systems and tools, and we confirm by the same channel you used.
        </p>
      </Section>

      <Section heading="What we may keep">
        <ul className="list-disc pl-6 space-y-3">
          <li>Invoices and transaction records that tax and accounting law requires us to keep.</li>
          <li>
            Copies that Instagram itself keeps. To remove a comment or message from Instagram, delete it in the Instagram app,
            or see Meta&apos;s own privacy controls.
          </li>
        </ul>
      </Section>

      <Section heading="Facebook / Instagram login data">
        <p>
          Our website does not offer “Log in with Facebook” or “Log in with Instagram”, so we do not store login data from Meta.
          The only Meta data we hold is what you send to our Instagram account, described in our{' '}
          <Link href="/privacy/" className="text-primary underline">Privacy Policy</Link>.
        </p>
      </Section>
    </LegalPage>
  )
}
