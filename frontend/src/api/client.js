import axios from 'axios';
import { tokenStorage } from '../lib/tokenStorage.js';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach the access token to every request.
api.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing = null;

async function refreshAccessToken() {
  const refreshToken = tokenStorage.getRefresh();
  if (!refreshToken) throw new Error('No refresh token');

  // Use a bare axios call so this request skips our own interceptors.
  const { data } = await axios.post(`${baseURL}/auth/refresh`, { refreshToken });
  tokenStorage.save({ accessToken: data.accessToken, refreshToken: data.refreshToken });
  return data.accessToken;
}

// On 401 with an expired token, refresh once and retry. If that fails, sign out.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const code = error.response?.data?.error?.code;
    const isAuthCall = original?.url?.includes('/auth/');

    if (status === 401 && code === 'TOKEN_EXPIRED' && !original._retried && !isAuthCall) {
      original._retried = true;
      try {
        refreshing = refreshing || refreshAccessToken();
        const newToken = await refreshing;
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        // Fall through to logout.
      } finally {
        refreshing = null;
      }
    }

    if (status === 401 && !isAuthCall) {
      tokenStorage.clear();
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(error);
  }
);
