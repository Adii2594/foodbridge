const KEY = "foodbridge_token";

// "Remember me" keeps the token in localStorage; otherwise it lasts only for the browser tab.
export const tokenStorage = {
  get: () => localStorage.getItem(KEY) || sessionStorage.getItem(KEY),
  set(token, remember) {
    this.clear();
    (remember ? localStorage : sessionStorage).setItem(KEY, token);
  },
  clear() {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
  },
};
