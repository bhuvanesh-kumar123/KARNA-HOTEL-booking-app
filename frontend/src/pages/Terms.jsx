import PageHeader from '../components/PageHeader';

const sections = [
  {
    title: 'Acceptance of terms',
    body: 'By using the KARNA HOTEL website and placing an order you agree to these terms. If you do not agree, please do not use the service.',
  },
  {
    title: 'Orders and pricing',
    body: 'All prices are displayed in Indian Rupees and are subject to applicable taxes. Prices are validated again on our server when your order is placed. We reserve the right to cancel an order if an item is unavailable or if a pricing error is detected; any payment already made will be refunded.',
  },
  {
    title: 'Delivery',
    body: 'We deliver within our service area during opening hours. Delivery estimates are indicative and may vary with weather, traffic and order volume. Someone aged 18 or over must be available to receive the order.',
  },
  {
    title: 'Cancellations and refunds',
    body: 'You may cancel an order while it is in the “Placed” or “Confirmed” stage from the order tracking page. Once preparation begins an order cannot be cancelled. Refunds for cancelled or failed online payments are processed to the original payment method within 5–7 business days.',
  },
  {
    title: 'Coupons and offers',
    body: 'Coupons are subject to the conditions shown on the offer, including minimum order value, expiry date and usage limits. Only one coupon may be applied per order. Coupons have no cash value and may be withdrawn at any time.',
  },
  {
    title: 'Reservations',
    body: 'Table reservations are requests until confirmed by our team. Tables are held for 15 minutes past the reserved time. We may contact you to verify large group bookings.',
  },
  {
    title: 'Reviews and content',
    body: 'You are responsible for the content you post. Reviews must be honest and based on a genuine experience. We may remove content that is abusive, misleading or unlawful.',
  },
  {
    title: 'Account responsibility',
    body: 'Keep your login credentials secure. You are responsible for activity that occurs under your account. Notify us immediately if you suspect unauthorised access.',
  },
  {
    title: 'Limitation of liability',
    body: 'To the extent permitted by law, our liability for any claim relating to an order is limited to the amount paid for that order. Nothing in these terms excludes liability that cannot be excluded by law.',
  },
  {
    title: 'Governing law',
    body: 'These terms are governed by the laws of India. Any disputes are subject to the exclusive jurisdiction of the courts of Madurai, Tamil Nadu.',
  },
];

const Terms = () => (
  <div>
    <PageHeader
      title="Terms of service"
      subtitle="The rules that apply when you order from or book a table with KARNA HOTEL."
      breadcrumb={[{ label: 'Terms' }]}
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

        <div className="mt-10 rounded-2xl bg-charcoal p-6 text-cream">
          <p className="text-sm font-semibold">Need help with an order?</p>
          <p className="mt-1 text-sm text-cream/60">
            Call{' '}
            <a href="tel:+919876543210" className="font-semibold text-gold-300 hover:underline">
              +91 98765 43210
            </a>{' '}
            or email{' '}
            <a href="mailto:support@karnahotel.com" className="font-semibold text-gold-300 hover:underline">
              support@karnahotel.com
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  </div>
);

export default Terms;
