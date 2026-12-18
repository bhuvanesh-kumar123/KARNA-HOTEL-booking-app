import PageHeader from '../components/PageHeader';

const sections = [
  {
    title: 'Information we collect',
    body: 'When you create an account or place an order we collect your name, email address, phone number and delivery address. If you contact us or leave a review, we also store the content of those messages so we can help you and improve our service.',
  },
  {
    title: 'How we use your information',
    body: 'We use your details to process orders, arrange delivery, confirm reservations and provide customer support. With your consent we may send you offers and updates; you can opt out at any time from your account or by contacting us.',
  },
  {
    title: 'Payments',
    body: 'Online payments are handled by Razorpay. Card and UPI details are submitted directly to Razorpay and are never stored on our servers. We only receive a payment confirmation and a transaction reference to reconcile your order.',
  },
  {
    title: 'Cookies and local storage',
    body: 'We store a small authentication token in your browser so you stay signed in. We do not use third-party advertising cookies. You can clear browser storage at any time, which will sign you out.',
  },
  {
    title: 'How we protect your data',
    body: 'Passwords are hashed with bcrypt and never stored in plain text. Access to customer data is restricted to authorised staff, and all administrative actions are authenticated and role-checked.',
  },
  {
    title: 'Sharing your information',
    body: 'We share only what is necessary with delivery partners and our payment processor. We do not sell your personal data to third parties.',
  },
  {
    title: 'Your rights',
    body: 'You can request a copy of your data, ask us to correct it, or ask us to delete your account by writing to privacy@karnahotel.com. We will respond within a reasonable timeframe, subject to legal record-keeping requirements.',
  },
  {
    title: 'Data retention',
    body: 'Order and payment records are retained for accounting and legal compliance. Account data is kept while your account is active and for a limited period afterwards.',
  },
];

const Privacy = () => (
  <div>
    <PageHeader
      title="Privacy policy"
      subtitle="How KARNA HOTEL collects, uses and protects your information."
      breadcrumb={[{ label: 'Privacy' }]}
    />

    <div className="container-x py-12">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm text-ink/50">Last updated: 10 December 2026</p>
        <div className="mt-8 space-y-8">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="font-display text-xl font-semibold text-maroon-900">{section.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">{section.body}</p>
            </section>
          ))}
        </div>

        <div className="mt-10 rounded-2xl bg-maroon-50 p-6">
          <p className="text-sm font-semibold text-maroon-900">Questions about your privacy?</p>
          <p className="mt-1 text-sm text-ink/60">
            Email{' '}
            <a href="mailto:privacy@karnahotel.com" className="font-semibold text-maroon-800 hover:underline">
              privacy@karnahotel.com
            </a>{' '}
            and our team will help.
          </p>
        </div>
      </div>
    </div>
  </div>
);

export default Privacy;
