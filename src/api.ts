import type {
  CustomerSummary,
  Order,
  OrderStatus,
  Product,
  SalesReport,
  SiteSettings,
} from './types.ts';

export async function fetchProducts(): Promise<Product[]> {
  const res = await fetch('/api/products');
  if (!res.ok) throw new Error('Unable to load medicines catalog.');
  const data = (await res.json()) as { products: Product[] };
  return data.products;
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const res = await fetch('/api/settings');
  if (!res.ok) throw new Error('Unable to load pharmacy settings.');
  return (await res.json()) as SiteSettings;
}

export function fileToBase64Payload(file: File): Promise<{ mimeType: string; dataBase64: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      const dataBase64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
      resolve({ mimeType: file.type || 'image/jpeg', dataBase64 });
    };
    reader.onerror = () => reject(new Error(`Failed to read file ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export async function uploadPrescriptionImage(file: File): Promise<string> {
  const payload = await fileToBase64Payload(file);
  const res = await fetch('/api/prescriptions/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Prescription upload failed.');
  }
  return data.url;
}

export async function submitOrder(payload: {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  notes: string;
  prescriptionImageUrl: string | null;
  items: { productId: string; quantity: number }[];
}): Promise<Order> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as { order?: Order; error?: string };
  if (!res.ok || !data.order) {
    throw new Error(data.error || 'Could not place order.');
  }
  return data.order;
}

export async function trackOrders(queryText: string): Promise<Order[]> {
  const res = await fetch(`/api/orders/track?query=${encodeURIComponent(queryText)}`);
  const data = (await res.json()) as { orders?: Order[]; error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Unable to track order.');
  }
  return data.orders ?? [];
}

// Admin APIs (Bearer token kept strictly in JS memory)
export async function getAdminAuthStatus(token: string | null): Promise<{
  configured: boolean;
  needsClaim: boolean;
  authenticated: boolean;
  adminEmail: string | null;
}> {
  const res = await fetch('/api/admin/auth-status', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Unable to verify admin status.');
  return (await res.json()) as {
    configured: boolean;
    needsClaim: boolean;
    authenticated: boolean;
    adminEmail: string | null;
  };
}

export async function claimAdminAccount(email: string, password: string): Promise<{
  token: string;
  adminEmail: string;
}> {
  const res = await fetch('/api/admin/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = (await res.json()) as { token?: string; adminEmail?: string; error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Failed to set up admin password.');
  }
  return { token: data.token, adminEmail: data.adminEmail || email };
}

export async function loginAdmin(password: string): Promise<{ token: string; adminEmail: string }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = (await res.json()) as { token?: string; adminEmail?: string; error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Invalid credentials.');
  }
  return { token: data.token, adminEmail: data.adminEmail || 'admin@msfriendsandco.com' };
}

export async function logoutAdmin(token: string): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function uploadProductImages(token: string, files: File[]): Promise<string[]> {
  const encoded = await Promise.all(files.map((f) => fileToBase64Payload(f)));
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ files: encoded }),
  });
  const data = (await res.json()) as { urls?: string[]; error?: string };
  if (!res.ok || !data.urls) {
    throw new Error(data.error || 'Product image upload failed.');
  }
  return data.urls;
}

export async function createProductAdmin(
  token: string,
  product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<Product> {
  const res = await fetch('/api/admin/products', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(product),
  });
  const data = (await res.json()) as { product?: Product; error?: string };
  if (!res.ok || !data.product) {
    throw new Error(data.error || 'Failed to add product.');
  }
  return data.product;
}

export async function updateProductAdmin(
  token: string,
  id: string,
  updates: Partial<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>,
): Promise<Product> {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(updates),
  });
  const data = (await res.json()) as { product?: Product; error?: string };
  if (!res.ok || !data.product) {
    throw new Error(data.error || 'Failed to update product.');
  }
  return data.product;
}

export async function deleteProductAdmin(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const data = (await res.json()) as { error?: string };
    throw new Error(data.error || 'Failed to delete product.');
  }
}

export async function fetchAdminOrders(token: string): Promise<Order[]> {
  const res = await fetch('/api/admin/orders', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json()) as { orders?: Order[]; error?: string };
  if (!res.ok) throw new Error(data.error || 'Unable to load orders.');
  return data.orders ?? [];
}

export async function updateAdminOrderStatus(
  token: string,
  orderId: string,
  status: OrderStatus,
): Promise<Order> {
  const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  });
  const data = (await res.json()) as { order?: Order; error?: string };
  if (!res.ok || !data.order) {
    throw new Error(data.error || 'Unable to update order status.');
  }
  return data.order;
}

export async function fetchAdminCustomers(token: string): Promise<CustomerSummary[]> {
  const res = await fetch('/api/admin/customers', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json()) as { customers?: CustomerSummary[]; error?: string };
  if (!res.ok) throw new Error(data.error || 'Unable to load customers.');
  return data.customers ?? [];
}

export async function updateAdminSettings(
  token: string,
  settings: Partial<SiteSettings>,
): Promise<SiteSettings> {
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(settings),
  });
  const data = (await res.json()) as SiteSettings & { error?: string };
  if (!res.ok) throw new Error(data.error || 'Unable to update settings.');
  return data;
}

export async function fetchAdminReports(token: string): Promise<SalesReport> {
  const res = await fetch('/api/admin/reports', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json()) as { report?: SalesReport; error?: string };
  if (!res.ok || !data.report) throw new Error(data.error || 'Unable to load sales reports.');
  return data.report;
}
