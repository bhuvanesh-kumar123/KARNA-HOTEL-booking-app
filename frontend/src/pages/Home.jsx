import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  ChefHat,
  Clock,
  Leaf,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  UtensilsCrossed,
} from 'lucide-react';
import api, { apiError } from '../services/api';
import { useCart } from '../context/CartContext';
import FoodCard from '../components/FoodCard';
import FoodImage from '../components/FoodImage';
import SectionHeading from '../components/SectionHeading';
import RatingStars from '../components/RatingStars';
import { formatCurrency } from '../utils/format';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=1600&q=80';

const Home = () => {
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [data, setData] = useState({ bestsellers: [], chefSpecials: [], categories: [], coupons: [], reviews: [] });
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);

  useEffect(() => {
    const load = async () => {
      const [featured, categories, coupons, reviews] = await Promise.allSettled([
        api.get('/products/featured'),
        api.get('/categories'),
        api.get('/coupons/public'),
        api.get('/reviews/featured'),
      ]);
      setData({
        bestsellers: featured.status === 'fulfilled' ? featured.value.data.data.bestsellers : [],
        chefSpecials: featured.status === 'fulfilled' ? featured.value.data.data.chefSpecials : [],
        categories: categories.status === 'fulfilled' ? categories.value.data.data.categories : [],
        coupons: coupons.status === 'fulfilled' ? coupons.value.data.data.coupons : [],
        reviews: reviews.status === 'fulfilled' ? reviews.value.data.data.reviews : [],
      });
      setLoading(false);
    };
    load();
  }, []);

  const handleAdd = async (product) => {
    setAddingId(product._id);
    try {
      await addItem(product._id);
    } catch (error) {
      if (error.code === 'AUTH_REQUIRED') {
        toast.error('Please log in to start your order');
        navigate('/login', { state: { from: { pathname: '/menu' } } });
      } else {
        toast.error(apiError(error));
      }
    } finally {
      setAddingId(null);
    }
  };

  const heroDish = data.bestsellers[0] || data.chefSpecials[0];
  const offer = data.coupons[0];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-charcoal text-cream">
        <div
          className="absolute inset-0 opacity-40"
          style={{ backgroundImage: `url(${HERO_IMAGE})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-charcoal via-charcoal/90 to-charcoal/40" />
        <div className="container-x relative grid items-center gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
          <div className="animate-fade-up">
            <span className="badge border border-gold-500/30 bg-gold-500/10 text-gold-300">
              <Sparkles className="h-3.5 w-3.5" /> Since 1987 · Madurai
            </span>
            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] text-cream sm:text-5xl lg:text-6xl">
              A table full of <span className="text-gold-400">tradition</span>, served hot.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-cream/70">
              Slow-cooked biryanis, fragrant Chettinad curries and breakfast classics made from
              heirloom recipes. Vegetarian and non-vegetarian, delivered with soul.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/menu" className="btn-gold">
                Order now <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/reservation"
                className="btn border border-cream/20 bg-transparent text-cream hover:border-gold-400 hover:text-gold-300"
              >
                Reserve a table
              </Link>
            </div>

            <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6">
              {[
                ['24+', 'Signature dishes'],
                ['4.8★', 'Guest rating'],
                ['30 min', 'Avg. delivery'],
              ].map(([value, label]) => (
                <div key={label}>
                  <p className="font-display text-2xl font-semibold text-gold-300">{value}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-wide text-cream/40">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {heroDish && (
            <div className="relative mx-auto w-full max-w-sm animate-fade-up lg:justify-self-end">
              <div className="absolute -inset-4 rounded-[2rem] bg-gold-500/10 blur-2xl" />
              <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/5 p-3 backdrop-blur">
                <FoodImage src={heroDish.image} alt={heroDish.name} className="aspect-[4/3] w-full rounded-2xl" />
                <div className="flex items-center justify-between gap-3 px-2 py-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.25em] text-gold-300">Chef's pick</p>
                    <p className="font-display text-lg font-semibold text-cream">{heroDish.name}</p>
                    <RatingStars value={heroDish.ratingAverage} count={heroDish.ratingCount} size="h-3.5 w-3.5" />
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gold-300">
                      {formatCurrency(heroDish.discountPrice ?? heroDish.price)}
                    </p>
                    <p className="text-[11px] text-cream/40">{heroDish.preparationTime} min</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-black/5 bg-white">
        <div className="container-x grid grid-cols-2 gap-6 py-6 md:grid-cols-4">
          {[
            { icon: Leaf, title: 'Farm-fresh produce', text: 'Sourced daily' },
            { icon: ChefHat, title: 'Heirloom recipes', text: 'Three generations' },
            { icon: Truck, title: 'Hot delivery', text: 'Within 30 minutes' },
            { icon: ShieldCheck, title: 'Secure payments', text: 'UPI · Cards · COD' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold-50 text-gold-700">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-charcoal">{title}</p>
                <p className="text-xs text-ink/50">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="container-x py-16">
        <SectionHeading
          eyebrow="Explore the kitchen"
          title="What are you craving today?"
          description="From breakfast idlis to midnight biryanis — every category is cooked to order."
          actionLabel="View full menu"
          actionTo="/menu"
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {data.categories.slice(0, 10).map((category) => (
            <Link
              key={category._id}
              to={`/menu?category=${category.slug}`}
              className="group relative overflow-hidden rounded-2xl bg-charcoal"
            >
              <FoodImage
                src={category.image}
                alt={category.name}
                className="aspect-[4/5] w-full opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal/90 via-charcoal/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="font-display text-base font-semibold text-cream">{category.name}</p>
                <p className="mt-0.5 text-[11px] uppercase tracking-wide text-gold-300">Explore</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Bestsellers */}
      <section className="bg-white py-16">
        <div className="container-x">
          <SectionHeading
            eyebrow="Guest favourites"
            title="The dishes people come back for"
            description="Hand-picked bestsellers, loved by thousands of guests across Madurai."
            actionLabel="Browse all dishes"
            actionTo="/menu?sort=popular"
          />
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="card overflow-hidden">
                  <div className="skeleton aspect-[4/3] w-full rounded-none" />
                  <div className="space-y-3 p-4">
                    <div className="skeleton h-4 w-2/3" />
                    <div className="skeleton h-3 w-full" />
                    <div className="skeleton h-8 w-24" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.bestsellers.map((product) => (
                <FoodCard
                  key={product._id}
                  product={product}
                  onAdd={handleAdd}
                  adding={addingId === product._id}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Offer banner */}
      <section className="container-x py-14">
        <div className="relative overflow-hidden rounded-3xl bg-maroon-900 px-6 py-10 text-cream md:px-12">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gold-500/20 blur-3xl" />
          <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-maroon-500/30 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="eyebrow text-gold-300">Limited-time offer</p>
              <h3 className="mt-2 font-display text-3xl font-semibold md:text-4xl">
                {offer ? `Save with code ${offer.code}` : 'Your first order, on us'}
              </h3>
              <p className="mt-2 max-w-xl text-sm text-cream/70">
                {offer
                  ? offer.description
                  : 'Use WELCOME10 for 10% off your first order above ₹299.'}
              </p>
            </div>
            <div className="flex gap-3">
              <Link to="/offers" className="btn-gold">
                See all offers
              </Link>
              <Link to="/menu" className="btn border border-cream/20 text-cream hover:border-gold-400">
                Order now
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* About split */}
      <section className="container-x grid items-center gap-12 py-16 lg:grid-cols-2">
        <div className="relative">
          <div className="overflow-hidden rounded-3xl">
            <FoodImage
              src="https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=1200&q=80"
              alt="Chef preparing Indian curry"
              className="aspect-[4/3] w-full"
            />
          </div>
          <div className="absolute -bottom-6 -right-2 hidden w-52 rounded-2xl bg-white p-4 shadow-soft sm:block">
            <p className="font-display text-3xl font-bold text-maroon-900">37</p>
            <p className="text-xs uppercase tracking-wide text-ink/50">Years of feeding Madurai</p>
          </div>
        </div>
        <div>
          <p className="eyebrow">Our story</p>
          <h2 className="section-title mt-2">Three generations. One kitchen. Endless flavour.</h2>
          <p className="mt-4 text-sm leading-relaxed text-ink/60">
            KARNA HOTEL began in 1987 as a modest breakfast counter near the Meenakshi Amman Temple.
            Today, the same family runs the kitchen — grinding masalas by hand, slow-cooking biryanis
            in sealed dum pots and welcoming every guest like family.
          </p>
          <ul className="mt-6 space-y-3">
            {[
              'Hand-ground masalas, roasted in small batches',
              'Separate vegetarian and non-vegetarian kitchens',
              'No artificial colours or preservatives',
            ].map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-ink/70">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gold-100 text-gold-800">
                  <UtensilsCrossed className="h-3 w-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <Link to="/about" className="btn-primary mt-8">
            Read our story <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white py-16">
        <div className="container-x">
          <SectionHeading eyebrow="Simple ordering" title="From craving to doorstep in three steps" center />
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { icon: UtensilsCrossed, step: '01', title: 'Pick your dishes', text: 'Browse veg and non-veg favourites, filter by spice, price and bestsellers.' },
              { icon: ShieldCheck, step: '02', title: 'Pay your way', text: 'Pay securely with UPI, cards, net banking — or choose cash on delivery.' },
              { icon: Truck, step: '03', title: 'Track & enjoy', text: 'Watch your order move from the kitchen to your door in real time.' },
            ].map(({ icon: Icon, step, title, text }) => (
              <div key={step} className="card relative p-7">
                <span className="absolute right-6 top-5 font-display text-4xl font-bold text-gold-100">{step}</span>
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-maroon-900 text-gold-300">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-5 font-display text-xl font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-ink/60">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      {data.reviews.length > 0 && (
        <section className="container-x py-16">
          <SectionHeading
            eyebrow="From our guests"
            title="Loved across Madurai"
            description="Real reviews from diners who keep coming back."
            actionLabel="Read all reviews"
            actionTo="/reviews"
          />
          <div className="grid gap-5 md:grid-cols-3">
            {data.reviews.slice(0, 3).map((review) => (
              <div key={review._id} className="card flex flex-col p-6">
                <Quote className="h-7 w-7 text-gold-400" />
                <p className="mt-4 flex-1 text-sm leading-relaxed text-ink/70">“{review.comment}”</p>
                <div className="mt-5 flex items-center gap-3 border-t border-black/5 pt-4">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-maroon-900 text-xs font-bold text-cream">
                    {review.user?.name?.slice(0, 1) || 'G'}
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{review.user?.name || 'Guest'}</p>
                    <RatingStars value={review.rating} size="h-3 w-3" showValue={false} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="container-x pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-charcoal px-8 py-12 text-cream md:px-14">
          <div className="absolute inset-0 bg-hero-grain" />
          <div className="relative flex flex-col items-center justify-between gap-6 md:flex-row">
            <div>
              <p className="eyebrow text-gold-300">Dine with us</p>
              <h2 className="mt-2 font-display text-3xl font-semibold md:text-4xl">
                Reserve your table for tonight
              </h2>
              <p className="mt-2 max-w-xl text-sm text-cream/60">
                Window seats, family tables and quiet corners — tell us what you love and we’ll set
                the table.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/reservation" className="btn-gold">
                Book a table <Clock className="h-4 w-4" />
              </Link>
              <Link to="/contact" className="btn border border-cream/20 text-cream hover:border-gold-400">
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
