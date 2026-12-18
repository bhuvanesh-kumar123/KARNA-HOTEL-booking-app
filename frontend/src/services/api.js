import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('karna_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  // For file uploads let the browser set the multipart boundary itself.
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    if (typeof config.headers?.set === 'function') config.headers.set('Content-Type', undefined);
    else delete config.headers['Content-Type'];
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hadToken = Boolean(localStorage.getItem('karna_token'));
      // Token expired/invalid — clear it and notify AuthContext so the UI
      // immediately falls back to the guest state.
      localStorage.removeItem('karna_token');
      localStorage.removeItem('karna_user');
      if (hadToken) window.dispatchEvent(new Event('karna:unauthorized'));
    }
    return Promise.reject(error);
  }
);

// Turns an API error into something a customer/admin can act on.
// The API returns field-level validation details in `errors`, e.g.
//   { message: 'Validation failed', errors: [{ field: 'phone', message: 'Phone must be 10 digits' }] }
// Previously we only surfaced `message`, so every invalid form showed the
// unhelpful "Validation failed" toast. Prefer the specific field messages, and
// keep the generic message only when no details are available.
export const apiError = (error) => {
  const data = error?.response?.data;
  const details = Array.isArray(data?.errors)
    ? data.errors
        .map((item) => (typeof item === 'string' ? item : item?.message))
        .filter(Boolean)
    : [];
  const uniqueDetails = [...new Set(details)];
  if (uniqueDetails.length) return uniqueDetails.join(' · ');
  if (data?.message) return data.message;
  if (error?.code === 'ERR_NETWORK' || error?.message === 'Network Error') {
    return 'Cannot reach the server. Please check the backend is running and try again.';
  }
  return error?.message || 'Something went wrong. Please try again.';
};

export const apiImage = (url) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  const origin = baseURL.startsWith('http') ? new URL(baseURL).origin : '';
  return `${origin}${url}`;
};

export default api;
