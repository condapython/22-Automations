import Link from 'next/link'
import LegalPage, { Section, LEGAL_EMAIL } from '@/components/LegalPage'

export const metadata = {
  title: 'Privacy Policy | 22-Automations',
  description:
    'How 22-Automations collects, uses and protects personal information from our website, contact form, Instagram account and customers.',
  alternates: { canonical: '/privacy/' },
}

export default function PrivacyPolicy() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="22-Automations (“we”, “us”) is based in the Greater Toronto Area, Ontario, Canada. This policy explains what personal information we collect when you visit 22automations.com, contact us, interact with our Instagram account @22.automations, or buy from us, and how we use and protect it."
    >
      <Section heading="1. Information we collect">
        <ul className="list-disc pl-6 space-y-3">
          <li>
            <strong className="text-white">Contact form.</strong> Your name, business email, company and the message you send.
            The form is delivered to our inbox through FormSubmit (formsubmit.co).
          </li>
          <li>
            <strong className="text-white">Cookies.</strong> A cookie that remembers your consent choice and, only if you allow
            analytics, first-party cookies that count visits and record how you found us. You can change this at any time
            with <em>Cookie Settings</em> in the footer.
          </li>
          <li>
            <strong className="text-white">Instagram.</strong> When you comment on our posts, mention us or send us a direct
            message, we receive through Meta&apos;s official Instagram API your username, Instagram-scoped ID, the content of
            your comment or message, and when it was sent. We do not access your account or anything you have not sent to us.
          </li>
          <li>
            <strong className="text-white">Customers.</strong> Contact and billing details needed to quote, deliver, install and
            support our products. Card payments through our POS terminals are processed by Helcim; we do not store full card numbers.
          </li>
        </ul>
      </Section>

      <Section heading="2. How we use it">
        <ul className="list-disc pl-6 space-y-3">
          <li>To reply to your questions and messages, and to understand what you need.</li>
          <li>To book consultations, prepare quotes, and deliver, install and support products you buy.</li>
          <li>To keep a record of enquiries so we can follow up once, if you asked for information.</li>
          <li>To improve our website and content (only with your consent for analytics cookies).</li>
        </ul>
        <p>We do not sell or rent your personal information.</p>
      </Section>

      <Section heading="3. Automated replies on Instagram">
        <p>
          Some replies to comments and direct messages on @22.automations are drafted or sent by our virtual assistant, which
          uses Claude, an AI model from Anthropic. To write a reply, the content of your comment or message is sent to
          Anthropic for processing. The assistant always says it is a virtual assistant if you ask, and you can ask for a
          person at any time.
        </p>
        <p>
          The assistant only replies to messages you send us. It never sends unsolicited direct messages, and it will not
          make up prices, discounts or guarantees.
        </p>
      </Section>

      <Section heading="4. Who we share it with">
        <p>We share personal information only with service providers that help us run our business:</p>
        <ul className="list-disc pl-6 space-y-2">
          <li>Meta Platforms (Instagram) — to receive and send comments and messages.</li>
          <li>Anthropic — to process messages for the virtual assistant.</li>
          <li>FormSubmit — to deliver contact-form messages.</li>
          <li>Netlify — to host this website.</li>
          <li>Helcim — to process card payments for POS customers.</li>
          <li>Our email provider — to send and receive email.</li>
        </ul>
        <p>
          Some of these providers store data outside Canada, including in the United States, where it may be subject to local
          law. We may also disclose information if required by law.
        </p>
      </Section>

      <Section heading="5. How long we keep it">
        <p>
          We keep enquiry and conversation records for up to 24 months after our last contact with you, unless you ask us to
          delete them sooner. We keep customer and transaction records for as long as tax and accounting law requires.
        </p>
      </Section>

      <Section heading="6. Your rights">
        <p>
          Under Canadian privacy law (PIPEDA) you can ask to see the personal information we hold about you, ask us to correct
          it, withdraw your consent, or ask us to delete it. See <Link href="/data-deletion/" className="text-primary underline">
          how to request deletion</Link>, or email us at{' '}
          <a href={`mailto:${LEGAL_EMAIL}`} className="text-primary underline">{LEGAL_EMAIL}</a>. We reply within 30 days.
        </p>
      </Section>

      <Section heading="7. Security">
        <p>
          We limit access to personal information to people who need it, keep API credentials in access-restricted storage,
          and use encrypted connections (HTTPS) for this website and our integrations.
        </p>
      </Section>

      <Section heading="8. Changes and contact">
        <p>
          If we change this policy we will update the date at the top of this page. Questions about privacy:{' '}
          <a href={`mailto:${LEGAL_EMAIL}`} className="text-primary underline">{LEGAL_EMAIL}</a>.
        </p>
      </Section>
    </LegalPage>
  )
}
