import { Link } from 'react-router-dom';
import { ArrowRight, Award, ChefHat, Heart, Leaf, ShieldCheck, Sprout, UtensilsCrossed } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import FoodImage from '../components/FoodImage';

const About = () => (
  <div>
    <PageHeader
      title="Our story"
      subtitle="Three generations of slow cooking, hand-ground masalas and the belief that every guest is family."
      breadcrumb={[{ label: 'About' }]}
    />

    <section className="container-x grid items-center gap-12 py-16 lg:grid-cols-2">
      <div className="relative">
        <div className="overflow-hidden rounded-3xl">
          <FoodImage
            src="https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=1200&q=80"
            alt="Traditional Indian kitchen"
            className="aspect-[4/3] w-full"
          />
        </div>
        <div className="absolute -bottom-6 -right-4 hidden w-56 rounded-2xl bg-maroon-900 p-5 text-cream shadow-soft sm:block">
          <p className="font-display text-4xl font-bold text-gold-300">1987</p>
          <p className="mt-1 text-xs uppercase tracking-wide text-cream/60">The year our first stove was lit</p>
        </div>
      </div>
      <div>
        <p className="eyebrow">Since 1987</p>
        <h2 className="section-title mt-2">It started with a single breakfast counter.</h2>
        <p className="mt-4 text-sm leading-relaxed text-ink/60">
          Near the Meenakshi Amman Temple, our grandfather set up four benches, one griddle and a
          pot of sambar. Word spread quickly — not because the food was fancy, but because it was
          honest. Every plate was cooked the way he cooked for his own family.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-ink/60">
          Nearly four decades later, the benches have become a full restaurant, but the philosophy
          hasn’t changed. We still roast and grind our masalas in small batches, still slow-cook
          biryanis in sealed dum pots, and still greet every guest the way our grandfather did.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-4">
          {[
            ['3', 'Generations of chefs'],
            ['24+', 'Signature dishes'],
            ['100%', 'Fresh, no preservatives'],
            ['4.8★', 'Average guest rating'],
          ].map(([value, label]) => (
            <div key={label} className="rounded-xl bg-white p-4 shadow-sm">
              <p className="font-display text-2xl font-bold text-maroon-900">{value}</p>
              <p className="mt-1 text-xs text-ink/50">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    <section className="bg-white py-16">
      <div className="container-x">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">What we stand for</p>
          <h2 className="section-title mt-2">Values we cook by</h2>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            {
              icon: Sprout,
              title: 'Fresh, always',
              text: 'Vegetables arrive before dawn. Masalas are roasted weekly. Nothing sits overnight.',
            },
            {
              icon: Heart,
              title: 'Cooked with care',
              text: 'Every order is made to order — no heat lamps, no shortcuts, no compromises.',
            },
            {
              icon: ShieldCheck,
              title: 'Hygiene first',
              text: 'Separate veg and non-veg kitchens, FSSAI-certified processes and daily deep cleans.',
            },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-6">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gold-50 text-gold-700">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-display text-xl font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-ink/60">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    <section className="container-x py-16">
      <div className="grid gap-10 lg:grid-cols-2">
        <div className="card overflow-hidden">
          <FoodImage
            src="https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=1200&q=80"
            alt="Signature biryani"
            className="aspect-[16/10] w-full"
          />
          <div className="p-6">
            <span className="badge-gold">
              <Award className="h-3 w-3" /> Signature
            </span>
            <h3 className="mt-3 font-display text-2xl font-semibold">The Karna Dum Biryani</h3>
            <p className="mt-2 text-sm text-ink/60">
              Aged basmati, 21 hand-ground spices, saffron milk and meat marinated overnight. Sealed
              with dough and slow-cooked over charcoal — the recipe has never changed.
            </p>
          </div>
        </div>
        <div className="card overflow-hidden">
          <FoodImage
            src="https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=1200&q=80"
            alt="South Indian breakfast"
            className="aspect-[16/10] w-full"
          />
          <div className="p-6">
            <span className="badge-veg">
              <Leaf className="h-3 w-3" /> Vegetarian
            </span>
            <h3 className="mt-3 font-display text-2xl font-semibold">Breakfast, the old way</h3>
            <p className="mt-2 text-sm text-ink/60">
              Batter fermented overnight, chutneys ground fresh at 5 AM, sambar simmered with
              drumstick and small onions. Simple food, done properly.
            </p>
          </div>
        </div>
      </div>
    </section>

    <section className="bg-charcoal py-16 text-cream">
      <div className="container-x grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="eyebrow text-gold-300">Meet the kitchen</p>
          <h2 className="mt-2 font-display text-3xl font-semibold md:text-4xl">
            Led by Chef Arjun Karna
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-cream/60">
            Trained in his grandmother’s kitchen before he could reach the stove, Chef Arjun brings
            two decades of experience across Chettinad, Malabar and Hyderabadi cuisines. He still
            tastes every batch of masala before service begins.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/menu" className="btn-gold">
              Taste the menu <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/reservation" className="btn border border-cream/20 text-cream hover:border-gold-400">
              Reserve a table
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[
            { icon: ChefHat, label: 'Made to order' },
            { icon: Leaf, label: 'Veg kitchen' },
            { icon: UtensilsCrossed, label: 'Non-veg kitchen' },
            { icon: Award, label: 'FSSAI certified' },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <Icon className="h-6 w-6 text-gold-400" />
              <p className="mt-3 text-sm font-medium text-cream/80">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  </div>
);

export default About;
