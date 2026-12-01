const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const getToken = () =>
  typeof window !== "undefined" ? localStorage.getItem("token") : null;

const headers = () => ({
  "Content-Type": "application/json",
  ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
});

async function request(path, opts = {}) {
  const res = await fetch(`${API}${path}`, {
    cache: "no-store",
    ...opts,
    headers: { ...headers(), ...opts.headers },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

export const api = {
  // Health & Bootstrap
  getHealth: () => request("/health"),
  getBootstrap: () => request("/marketplace/bootstrap"),
  updateCommissionRate: (commissionRate) =>
    request("/marketplace/commission", {
      method: "PUT",
      body: JSON.stringify({ commissionRate }),
    }),
  subscribeNewsletter: (email) =>
    request("/marketplace/newsletter", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  sendContactMessage: (body) =>
    request("/marketplace/contact", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // Auth
  register: (body) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  getMe: () => request("/auth/me"),
  updateProfile: (body) =>
    request("/auth/profile", { method: "PUT", body: JSON.stringify(body) }),
  updatePassword: (body) =>
    request("/auth/password", { method: "PUT", body: JSON.stringify(body) }),

  // Products
  getProducts: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "" && v !== "All") {
        qs.set(k, String(v));
      }
    });
    const query = qs.toString();
    return request(`/products${query ? `?${query}` : ""}`);
  },
  getProduct: (slug) => request(`/products/${slug}`),
  createProduct: (body) =>
    request("/products", { method: "POST", body: JSON.stringify(body) }),
  updateProduct: (id, body) =>
    request(`/products/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteProduct: (id) =>
    request(`/products/${id}`, { method: "DELETE" }),
  addReview: (slug, body) =>
    request(`/products/${slug}/reviews`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteReview: (slug, reviewId) =>
    request(`/products/${slug}/reviews/${reviewId}`, { method: "DELETE" }),

  // Vendors
  getVendors: () => request("/vendors"),
  toggleVendorStatus: (id) =>
    request(`/vendors/${id}/status`, { method: "PUT" }),
  requestVendorPayout: (id) =>
    request(`/vendors/${id}/payout`, { method: "POST" }),

  // Orders
  validateCoupon: (code) =>
    request("/orders/validate-coupon", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),
  placeOrder: (body) =>
    request("/orders", { method: "POST", body: JSON.stringify(body) }),
  getOrders: () => request("/orders"),
  myOrders: () => request("/orders/my"),
  updateSubOrderStatus: (subId, status) =>
    request(`/orders/sub/${subId}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    }),

  // Admin Portal
  getAdminOverview: () => request("/admin/overview"),
  createCoupon: (body) =>
    request("/admin/coupons", { method: "POST", body: JSON.stringify(body) }),
  deleteCoupon: (code) =>
    request(`/admin/coupons/${encodeURIComponent(code)}`, { method: "DELETE" }),
  updateQueryStatus: (id, status) =>
    request(`/admin/queries/${id}`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    }),
  deleteQuery: (id) =>
    request(`/admin/queries/${id}`, { method: "DELETE" }),

  // Supabase Image Upload
  uploadImage: (body) =>
    request("/upload/image", { method: "POST", body: JSON.stringify(body) }),
};
