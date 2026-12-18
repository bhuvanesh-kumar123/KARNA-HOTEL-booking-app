import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, HelpCircle } from 'lucide-react';
import PageHeader from '../components/PageHeader';

const faqs = [
  {
    q: 'How do I place an order?',
    a: 'Create an account or log in, browse the menu, add dishes to your cart, then proceed to checkout. Choose your delivery address and payment method, and confirm your order. You will receive live status updates in your account.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept UPI, debit/credit cards and net banking through Razorpay, as well as cash on delivery. All online payments are verified securely on our server before an order is marked paid.',
  },
  {
    q: 'How long does delivery take?',
    a: 'Most orders arrive within 30–45 minutes depending on your distance and the dishes ordered. You can track the exact status from the My Orders page.',
  },
  {
    q: 'Can I cancel my order?',
    a: 'Orders can be cancelled from the order tracking page while they are in the “Placed” or “Confirmed” stage. Once the kitchen starts preparing, cancellation is not possible — please call us for urgent issues.',
  },
  {
    q: 'Do you have vegetarian and non-vegetarian options?',
    a: 'Yes. We run separate vegetarian and non-vegetarian kitchens. Every dish is clearly marked with a green or red indicator on the menu.',
  },
  {
    q: 'How do I apply a coupon?',
    a: 'Open your cart, enter the coupon code in the “Coupon code” box and press Apply. The discount will be reflected in your order summary. Only one coupon can be used per order.',
  },
  {
    q: 'Can I book a table online?',
    a: 'Yes. Use the Reservation page to choose a date, time and party size. Our team confirms availability and may call you to verify details.',
  },
  {
    q: 'What are the delivery charges?',
    a: 'Delivery is ₹49 for orders below ₹999. Orders of ₹999 and above qualify for free delivery. A 5% GST is applied to all orders.',
  },
  {
    q: 'Is my personal information safe?',
    a: 'Yes. Passwords are hashed, payments are processed by Razorpay, and we never store card details. Read our Privacy Policy for full details.',
  },
  {
    q: 'How do I reset my password?',
    a: 'Click “Forgot password?” on the login page and enter your email. You will receive a reset link valid for 15 minutes.',
  },
];

const FAQ = () => {
  const [open, setOpen] = useState(0);

  return (
    <div>
      <PageHeader
        title="Frequently asked questions"
        subtitle="Everything you need to know about ordering, delivery, payments and reservations."
        breadcrumb={[{ label: 'FAQ' }]}
      />

      <div className="container-x py-12">
        <div className="mx-auto max-w-3xl space-y-3">
          {faqs.map((faq, index) => (
            <div key={faq.q} className="card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpen(open === index ? -1 : index)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              >
                <span className="flex items-center gap-3 text-sm font-semibold md:text-base">
                  <HelpCircle className="h-5 w-5 shrink-0 text-gold-600" />
                  {faq.q}
                </span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-ink/40 transition ${open === index ? 'rotate-180' : ''}`}
                />
              </button>
              {open === index && (
                <div className="border-t border-black/5 px-5 py-4 pl-13 text-sm leading-relaxed text-ink/60">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mx-auto mt-10 max-w-3xl rounded-2xl bg-charcoal p-6 text-center text-cream">
          <h2 className="font-display text-2xl font-semibold">Still have a question?</h2>
          <p className="mt-2 text-sm text-cream/60">Our team is happy to help.</p>
          <Link to="/contact" className="btn-gold mt-4">
            Contact us
          </Link>
        </div>
      </div>
    </div>
  );
};

export default FAQ;
