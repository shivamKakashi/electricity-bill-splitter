export const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

const TOKEN_KEY = "token";

// localStorage can be unavailable (private mode); then the login lasts until the tab closes.
let memoryToken = null;
export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return memoryToken;
  }
};
export const setToken = (token) => {
  memoryToken = token;
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
};

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

// The host sometimes turns requests away for a minute or so before they reach
// the backend, so wait and try again. Waits add up to about a minute.
const RETRY_WAITS = [5000, 10000, 20000, 30000];
const BUSY_STATUSES = [429, 503];

// Tells the app how many requests are waiting to be retried, so it can say so.
let retrying = 0;
let onRetryChange = () => {};
export const setRetryHandler = (handler) => {
  onRetryChange = handler;
};
const waitToRetry = async (ms) => {
  onRetryChange(++retrying);
  await new Promise((resolve) => setTimeout(resolve, ms));
  onRetryChange(--retrying);
};

// When the connection fails we can't tell whether the backend acted on the
// request, so only repeat it if doing it twice is harmless (`repeatable`).
// A busy status means it was never handled, so that is always repeated.
async function fetchWithRetry(url, options, repeatable) {
  for (let attempt = 0; ; attempt++) {
    const canWait = attempt < RETRY_WAITS.length;
    try {
      const res = await fetch(url, options);
      if (!BUSY_STATUSES.includes(res.status) || !canWait) return res;
    } catch (error) {
      if (!repeatable || !canWait || navigator.onLine === false) throw error;
    }
    await waitToRetry(RETRY_WAITS[attempt]);
  }
}

// Sends a request to the backend. `json` is sent as a JSON body; `body` as is (e.g. FormData).
export async function request(
  path,
  { method = "GET", json, body, repeatable = ["GET", "PUT", "PATCH"].includes(method) } = {}
) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  }

  let res;
  try {
    res = await fetchWithRetry(`${API_URL}${path}`, { method, headers, body }, repeatable);
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }

  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) onUnauthorized();
  if (!res.ok || data.success === false) {
    throw new Error(
      data.message ||
        (BUSY_STATUSES.includes(res.status)
          ? "The server is busy. Please try again in a few minutes."
          : `Request failed (${res.status})`)
    );
  }
  return data;
}
