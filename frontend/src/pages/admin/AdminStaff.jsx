import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Plus, RefreshCw, ShieldCheck, UserCog } from 'lucide-react';
import api, { apiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import AdminHeader from '../../components/admin/AdminHeader';
import Spinner from '../../components/Spinner';
import Modal from '../../components/Modal';
import { formatDate, initials } from '../../utils/format';

const roleStyles = {
  super_admin: 'bg-maroon-900 text-cream',
  admin: 'bg-maroon-50 text-maroon-800',
  kitchen_staff: 'bg-gold-100 text-gold-800',
};

const emptyForm = { name: '', email: '', phone: '', password: '', role: 'kitchen_staff' };

const AdminStaff = () => {
  const { user: currentUser, isSuperAdmin } = useAuth();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/staff');
      setStaff(data.data.staff);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = (member) => {
    setEditing(member);
    setForm({
      name: member.name || '',
      email: member.email || '',
      phone: member.phone || '',
      password: '',
      role: member.role,
    });
    setOpen(true);
  };

  const set = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.replace(/\D/g, '').slice(0, 10),
      };
      // Non-super-admins may not submit admin/super_admin roles (the API rejects it),
      // so only include the role when the current user is allowed to assign it.
      if (isSuperAdmin || !['admin', 'super_admin'].includes(form.role)) {
        payload.role = form.role;
      }
      if (editing) {
        await api.put(`/admin/staff/${editing._id}`, payload);
        toast.success('Staff member updated');
      } else {
        await api.post('/admin/staff', {
          ...payload,
          email: form.email.trim(),
          password: form.password,
        });
        toast.success('Staff member added');
      }
      setOpen(false);
      load();
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (member) => {
    try {
      await api.put(`/admin/staff/${member._id}`, { isActive: !member.isActive });
      toast.success(member.isActive ? 'Account disabled' : 'Account enabled');
      load();
    } catch (error) {
      toast.error(apiError(error));
    }
  };

  const roleOptions = isSuperAdmin ? ['kitchen_staff', 'admin', 'super_admin'] : ['kitchen_staff'];

  return (
    <div className="space-y-5">
      <AdminHeader title="Staff" subtitle="Manage kitchen and admin access.">
        <button type="button" onClick={load} className="btn-outline btn-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
        <button type="button" onClick={openCreate} className="btn-primary btn-sm">
          <Plus className="h-4 w-4" /> Add staff
        </button>
      </AdminHeader>

      {!isSuperAdmin && (
        <div className="rounded-xl border border-gold-200 bg-gold-50 p-3 text-xs text-gold-800">
          <ShieldCheck className="mr-1 inline h-4 w-4" />
          Only a super admin can create or change admin-level accounts. You can manage kitchen staff.
        </div>
      )}

      {loading ? (
        <Spinner label="Loading staff…" />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Contact</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {staff.map((member) => (
                <tr key={member._id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-charcoal text-xs font-bold text-cream">
                        {initials(member.name)}
                      </span>
                      <div>
                        <p className="font-semibold">{member.name}</p>
                        <p className="text-xs text-ink/40">{member.email}</p>
                      </div>
                    </div>
                  </td>
                  <td>{member.phone}</td>
                  <td>
                    <span className={`badge capitalize ${roleStyles[member.role] || 'bg-black/5 text-ink/60'}`}>
                      {member.role.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="whitespace-nowrap text-xs text-ink/50">{formatDate(member.createdAt)}</td>
                  <td>
                    <span className={`badge ${member.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                      {member.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      {member._id !== currentUser?._id && (isSuperAdmin || member.role !== 'super_admin') && (
                        <button
                          type="button"
                          onClick={() => openEdit(member)}
                          className="grid h-8 w-8 place-items-center rounded-full text-ink/50 hover:bg-maroon-50 hover:text-maroon-800"
                          aria-label="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      {member._id !== currentUser?._id && member.role !== 'super_admin' && (
                        <button
                          type="button"
                          onClick={() => toggleActive(member)}
                          className="rounded-full bg-black/5 px-3 py-1.5 text-xs font-semibold text-ink/60 hover:bg-black/10"
                        >
                          {member.isActive ? 'Disable' : 'Enable'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {staff.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-ink/40">
                    <UserCog className="mx-auto mb-2 h-8 w-8 text-ink/20" />
                    No staff accounts yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? `Edit ${editing.name}` : 'Add staff member'}>
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Full name</label>
              <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} required minLength={2} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={form.phone} onChange={(e) => set('phone', e.target.value.replace(/\D/g, '').slice(0, 10))} required />
            </div>
            {!editing && (
              <div className="sm:col-span-2">
                <label className="label">Email</label>
                <input type="email" className="input" value={form.email} onChange={(e) => set('email', e.target.value)} required />
              </div>
            )}
            {!editing && (
              <div className="sm:col-span-2">
                <label className="label">Temporary password</label>
                <input type="password" className="input" value={form.password} onChange={(e) => set('password', e.target.value)} required minLength={8} />
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="label">Role</label>
              {editing && !isSuperAdmin && ['admin', 'super_admin'].includes(form.role) ? (
                <input className="input bg-black/[0.03] capitalize" value={form.role.replace('_', ' ')} disabled />
              ) : (
                <select className="input" value={form.role} onChange={(e) => set('role', e.target.value)}>
                  {roleOptions.map((role) => (
                    <option key={role} value={role}>
                      {role.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-black/5 pt-4">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary btn-sm">
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminStaff;
