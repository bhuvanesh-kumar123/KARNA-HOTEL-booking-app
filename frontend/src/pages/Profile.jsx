import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Home, Lock, MapPin, Plus, Trash2, User } from 'lucide-react';
import api, { apiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import { initials } from '../utils/format';

const emptyAddress = { label: 'Home', line1: '', line2: '', city: '', state: '', pincode: '', landmark: '' };

const tabs = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'addresses', label: 'Addresses', icon: MapPin },
  { id: 'security', label: 'Security', icon: Lock },
];

const Profile = () => {
  const { user, setUser } = useAuth();
  const [tab, setTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({ name: '', phone: '' });
  const [addresses, setAddresses] = useState([]);
  const [newAddress, setNewAddress] = useState(emptyAddress);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/users/profile')
      .then(({ data }) => {
        setProfile({ name: data.data.user.name, phone: data.data.user.phone });
        setAddresses(data.data.addresses);
      })
      .catch((error) => toast.error(apiError(error)))
      .finally(() => setLoading(false));
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/users/profile', profile);
      setUser(data.data.user);
      toast.success('Profile updated');
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSaving(false);
    }
  };

  const addAddress = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/users/addresses', newAddress);
      setAddresses((prev) => [data.data.address, ...prev]);
      setNewAddress(emptyAddress);
      setShowAddressForm(false);
      toast.success('Address added');
    } catch (error) {
      toast.error(apiError(error));
    }
  };

  const makeDefault = async (address) => {
    try {
      await api.put(`/users/addresses/${address._id}`, { isDefault: true });
      setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a._id === address._id })));
      toast.success('Default address updated');
    } catch (error) {
      toast.error(apiError(error));
    }
  };

  const deleteAddress = async (id) => {
    if (!window.confirm('Delete this address?')) return;
    try {
      await api.delete(`/users/addresses/${id}`);
      setAddresses((prev) => prev.filter((a) => a._id !== id));
      toast.success('Address deleted');
    } catch (error) {
      toast.error(apiError(error));
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirm) {
      toast.error('New passwords do not match');
      return;
    }
    if (passwords.newPassword.length < 8 || !/[A-Za-z]/.test(passwords.newPassword) || !/\d/.test(passwords.newPassword)) {
      toast.error('Password must be at least 8 characters and include a letter and a number');
      return;
    }
    setSaving(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password changed successfully');
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading your profile…" />;

  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-maroon-900 font-display text-xl font-bold text-cream">
          {initials(user?.name)}
        </span>
        <div>
          <h1 className="font-display text-3xl font-bold">{user?.name}</h1>
          <p className="text-sm text-ink/50">
            {user?.email} · <span className="capitalize">{user?.role?.replace('_', ' ')}</span>
          </p>
        </div>
      </div>

      <div className="no-scrollbar mt-8 flex gap-2 overflow-x-auto border-b border-black/5 pb-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${
              tab === id ? 'bg-maroon-900 text-cream' : 'text-ink/60 hover:bg-maroon-50'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      <div className="mt-6 max-w-3xl">
        {tab === 'profile' && (
          <form onSubmit={saveProfile} className="card p-6">
            <h2 className="font-display text-xl font-semibold">Personal details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Full name</label>
                <input
                  className="input"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  required
                  minLength={2}
                />
              </div>
              <div>
                <label className="label">Phone</label>
                <input
                  className="input"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Email (cannot be changed)</label>
                <input className="input bg-black/[0.03]" value={user?.email || ''} disabled />
              </div>
            </div>
            <button type="submit" disabled={saving} className="btn-primary mt-5">
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </form>
        )}

        {tab === 'addresses' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">Saved addresses</h2>
              <button type="button" onClick={() => setShowAddressForm((v) => !v)} className="btn-outline btn-sm">
                <Plus className="h-4 w-4" /> Add address
              </button>
            </div>

            {showAddressForm && (
              <form onSubmit={addAddress} className="card grid gap-3 p-5 sm:grid-cols-2">
                <div>
                  <label className="label">Label</label>
                  <select className="input" value={newAddress.label} onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}>
                    <option>Home</option>
                    <option>Work</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label className="label">Landmark (optional)</label>
                  <input className="input" value={newAddress.landmark} onChange={(e) => setNewAddress({ ...newAddress, landmark: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Address line 1</label>
                  <input className="input" value={newAddress.line1} onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })} required />
                </div>
                <div>
                  <label className="label">City</label>
                  <input className="input" value={newAddress.city} onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })} required />
                </div>
                <div>
                  <label className="label">State</label>
                  <input className="input" value={newAddress.state} onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Pincode</label>
                  <input className="input" value={newAddress.pincode} onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })} required />
                </div>
                <div className="flex items-end gap-2">
                  <button type="submit" className="btn-primary btn-sm">Save address</button>
                  <button type="button" onClick={() => setShowAddressForm(false)} className="btn-ghost btn-sm">Cancel</button>
                </div>
              </form>
            )}

            {addresses.length === 0 ? (
              <div className="card p-8 text-center text-sm text-ink/50">
                <Home className="mx-auto h-8 w-8 text-gold-500" />
                <p className="mt-3">No saved addresses yet.</p>
              </div>
            ) : (
              addresses.map((address) => (
                <div key={address._id} className="card flex flex-wrap items-start justify-between gap-3 p-5">
                  <div>
                    <p className="font-semibold">
                      {address.label}
                      {address.isDefault && <span className="badge-gold ml-2">Default</span>}
                    </p>
                    <p className="mt-1 text-sm text-ink/60">
                      {address.line1}
                      {address.line2 ? `, ${address.line2}` : ''}
                      <br />
                      {address.city}, {address.state} — {address.pincode}
                      {address.landmark ? ` (near ${address.landmark})` : ''}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {!address.isDefault && (
                      <button type="button" onClick={() => makeDefault(address)} className="btn-ghost btn-sm">
                        Make default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteAddress(address._id)}
                      className="grid h-9 w-9 place-items-center rounded-full text-ink/40 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'security' && (
          <form onSubmit={changePassword} className="card p-6">
            <h2 className="font-display text-xl font-semibold">Change password</h2>
            <p className="mt-1 text-sm text-ink/50">Use a strong password with letters and numbers.</p>
            <div className="mt-4 space-y-4">
              <div>
                <label className="label">Current password</label>
                <input
                  type="password"
                  className="input"
                  value={passwords.currentPassword}
                  onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                  required
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">New password</label>
                  <input
                    type="password"
                    className="input"
                    value={passwords.newPassword}
                    onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                    minLength={8}
                    required
                  />
                </div>
                <div>
                  <label className="label">Confirm new password</label>
                  <input
                    type="password"
                    className="input"
                    value={passwords.confirm}
                    onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>
            <button type="submit" disabled={saving} className="btn-primary mt-5">
              {saving ? 'Updating…' : 'Update password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default Profile;
