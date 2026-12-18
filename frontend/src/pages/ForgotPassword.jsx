import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Mail } from 'lucide-react';
import api, { apiError } from '../services/api';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setSent(true);
      toast.success(data.message);
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <p className="eyebrow">Password help</p>
      <h1 className="mt-1 font-display text-3xl font-bold">Reset your password</h1>
      <p className="mt-2 text-sm text-ink/50">
        Enter your account email and we’ll send you a secure reset link (valid for 15 minutes).
      </p>

      {sent ? (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800">
          <p className="font-semibold">Check your inbox</p>
          <p className="mt-1">
            If an account exists for <strong>{email}</strong>, a reset link has been sent. In local
            development, the link is printed in the backend console.
          </p>
          <Link to="/login" className="btn-outline btn-sm mt-4">
            <ArrowLeft className="h-4 w-4" /> Back to login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            <Mail className="h-4 w-4" /> {loading ? 'Sending…' : 'Send reset link'}
          </button>
          <Link to="/login" className="block text-center text-sm text-ink/50 hover:text-maroon-900">
            Back to login
          </Link>
        </form>
      )}
    </div>
  );
};

export default ForgotPassword;
