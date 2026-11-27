const API_BASE = "/api";

export class ApiError extends Error {
  constructor(message, status = 0, errors = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

async function request(path, { method = "GET", body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("Сервер недоступен. Проверьте соединение и попробуйте ещё раз.");
  }

  const raw = await response.text();
  let data = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const details = Array.isArray(data?.errors) ? data.errors : [];
    throw new ApiError(
      data?.error || `Ошибка запроса (${response.status})`,
      response.status,
      details,
    );
  }

  return data;
}

export const api = {
  services: () => request("/services"),
  service: (slug) => request(`/services/${encodeURIComponent(slug)}`),
  masters: () => request("/masters"),
  master: (slug) => request(`/masters/${encodeURIComponent(slug)}`),
  availability: ({ date, service, master = "any" }) => {
    const params = new URLSearchParams({ date, service, master: String(master) });
    return request(`/availability?${params.toString()}`);
  },
  createBooking: (payload) => request("/bookings", { method: "POST", body: payload }),
  sendMessage: (payload) => request("/messages", { method: "POST", body: payload }),

  login: (payload) => request("/auth/login", { method: "POST", body: payload }),
  register: (payload) => request("/auth/register", { method: "POST", body: payload }),
  logout: () => request("/auth/logout", { method: "POST" }),
  me: () => request("/auth/me"),
  updateProfile: (payload) => request("/auth/profile", { method: "PATCH", body: payload }),
  changePassword: (payload) => request("/auth/password", { method: "POST", body: payload }),

  accountBookings: () => request("/account/bookings"),
  cancelBooking: (id) => request(`/account/bookings/${id}/cancel`, { method: "PATCH" }),
};
