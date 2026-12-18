import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Clock, MapPin, Percent, Save, Store, Truck } from 'lucide-react';
import api, { apiError } from '../../services/api';
import AdminHeader from '../../components/admin/AdminHeader';
import Spinner from '../../components/Spinner';

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const normalizeHours = (hours = []) =>
  days.map((day) => {
    const found = hours.find((h) => h.day === day);
    return { day, open: found?.open || '11:00', close: found?.close || '22:30' };
  });

const AdminSettings = () => {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/admin/settings')
      .then(({ data }) => {
        const value = data.data.settings;
        setSettings({
          ...value,
          address: {
            line1: value.address?.line1 || '',
            line2: value.address?.line2 || '',
            city: value.address?.city || '',
            state: value.address?.state || '',
            pincode: value.address?.pincode || '',
          },
          social: {
            instagram: value.social?.instagram || '',
            facebook: value.social?.facebook || '',
            x: value.social?.x || '',
          },
          openingHours: normalizeHours(value.openingHours),
        });
      })
      .catch((error) => toast.error(apiError(error)))
      .finally(() => setLoading(false));
  }, []);

  const set = (field, value) => setSettings((current) => ({ ...current, [field]: value }));
  const setAddress = (field, value) => setSettings((current) => ({ ...current, address: { ...current.address, [field]: value } }));
  const setSocial = (field, value) => setSettings((current) => ({ ...current, social: { ...current.social, [field]: value } }));
  const setHours = (index, field, value) =>
    setSettings((current) => ({
      ...current,
      openingHours: current.openingHours.map((entry, i) => (i === index ? { ...entry, [field]: value } : entry)),
    }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: settings.name,
        tagline: settings.tagline,
        description: settings.description,
        phone: settings.phone,
        email: settings.email,
        address: settings.address,
        openingHours: settings.openingHours,
        taxRate: Number(settings.taxRate),
        deliveryFee: Number(settings.deliveryFee),
        freeDeliveryAbove: Number(settings.freeDeliveryAbove),
        minOrder: Number(settings.minOrder),
        isOpen: settings.isOpen,
        mapUrl: settings.mapUrl,
        social: settings.social,
      };
      const { data } = await api.put('/admin/settings', payload);
      setSettings((current) => ({ ...current, ...data.data.settings }));
      toast.success('Settings saved');
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading settings…" />;
  if (!settings) return <p className="text-sm text-ink/50">Could not load settings.</p>;

  return (
    <form onSubmit={save} className="space-y-5">
      <AdminHeader title="Restaurant settings" subtitle="These details power the website, receipts and delivery calculations.">
        <button type="submit" disabled={saving} className="btn-primary btn-sm">
          <Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save changes'}
        </button>
      </AdminHeader>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
            <Store className="h-5 w-5 text-maroon-800" /> Identity
          </h2>
          <div className="mt-4 space-y-3">
            <div>
              <label className="label">Restaurant name</label>
              <input className="input" value={settings.name} onChange={(e) => set('name', e.target.value)} required />
            </div>
            <div>
              <label className="label">Tagline</label>
              <input className="input" value={settings.tagline} onChange={(e) => set('tagline', e.target.value)} />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea className="input min-h-[100px]" value={settings.description} onChange={(e) => set('description', e.target.value)} />
            </div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={settings.isOpen} onChange={(e) => set('isOpen', e.target.checked)} />
              Accepting orders right now
            </label>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
            <MapPin className="h-5 w-5 text-maroon-800" /> Contact & location
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Phone</label>
              <input className="input" value={settings.phone} onChange={(e) => set('phone', e.target.value)} />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" value={settings.email} onChange={(e) => set('email', e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Address line 1</label>
              <input className="input" value={settings.address.line1} onChange={(e) => setAddress('line1', e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Address line 2</label>
              <input className="input" value={settings.address.line2} onChange={(e) => setAddress('line2', e.target.value)} />
            </div>
            <div>
              <label className="label">City</label>
              <input className="input" value={settings.address.city} onChange={(e) => setAddress('city', e.target.value)} />
            </div>
            <div>
              <label className="label">State</label>
              <input className="input" value={settings.address.state} onChange={(e) => setAddress('state', e.target.value)} />
            </div>
            <div>
              <label className="label">Pincode</label>
              <input className="input" value={settings.address.pincode} onChange={(e) => setAddress('pincode', e.target.value)} />
            </div>
            <div>
              <label className="label">Google Maps URL</label>
              <input className="input" value={settings.mapUrl} onChange={(e) => set('mapUrl', e.target.value)} />
            </div>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
            <Truck className="h-5 w-5 text-maroon-800" /> Charges & tax
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Tax rate (%)</label>
              <input type="number" min="0" max="30" className="input" value={settings.taxRate} onChange={(e) => set('taxRate', e.target.value)} />
            </div>
            <div>
              <label className="label">Delivery fee (₹)</label>
              <input type="number" min="0" className="input" value={settings.deliveryFee} onChange={(e) => set('deliveryFee', e.target.value)} />
            </div>
            <div>
              <label className="label">Free delivery above (₹)</label>
              <input type="number" min="0" className="input" value={settings.freeDeliveryAbove} onChange={(e) => set('freeDeliveryAbove', e.target.value)} />
            </div>
            <div>
              <label className="label">Minimum order (₹)</label>
              <input type="number" min="0" className="input" value={settings.minOrder} onChange={(e) => set('minOrder', e.target.value)} />
            </div>
          </div>
          <p className="mt-3 flex items-center gap-1 rounded-xl bg-gold-50 p-3 text-xs text-gold-800">
            <Percent className="h-3.5 w-3.5" /> Charges are applied by the server at checkout.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
            <Clock className="h-5 w-5 text-maroon-800" /> Opening hours
          </h2>
          <div className="mt-4 space-y-2">
            {settings.openingHours.map((entry, index) => (
              <div key={entry.day} className="grid grid-cols-[1fr_auto_auto] items-center gap-2">
                <span className="text-sm font-medium">{entry.day}</span>
                <input type="time" className="input w-auto py-2" value={entry.open} onChange={(e) => setHours(index, 'open', e.target.value)} />
                <input type="time" className="input w-auto py-2" value={entry.close} onChange={(e) => setHours(index, 'close', e.target.value)} />
              </div>
            ))}
          </div>

          <h3 className="mt-5 text-sm font-semibold">Social links</h3>
          <div className="mt-2 space-y-2">
            {['instagram', 'facebook', 'x'].map((network) => (
              <div key={network}>
                <label className="label capitalize">{network}</label>
                <input className="input" value={settings.social[network]} onChange={(e) => setSocial(network, e.target.value)} />
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save settings'}
        </button>
      </div>
    </form>
  );
};

export default AdminSettings;
