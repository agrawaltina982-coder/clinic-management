// Tokens live in localStorage so a page refresh keeps the session.
// Use this for demo purposes; production apps should prefer httpOnly cookies.
const ACCESS = 'clinic.accessToken';
const REFRESH = 'clinic.refreshToken';
const USER = 'clinic.user';

export const tokenStorage = {
  getAccess: () => localStorage.getItem(ACCESS),
  getRefresh: () => localStorage.getItem(REFRESH),
  getUser: () => {
    try {
      return JSON.parse(localStorage.getItem(USER));
    } catch {
      return null;
    }
  },
  save({ accessToken, refreshToken, user }) {
    if (accessToken) localStorage.setItem(ACCESS, accessToken);
    if (refreshToken) localStorage.setItem(REFRESH, refreshToken);
    if (user) localStorage.setItem(USER, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(ACCESS);
    localStorage.removeItem(REFRESH);
    localStorage.removeItem(USER);
  },
};
