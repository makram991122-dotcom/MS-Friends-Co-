import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  UPLOADS_DIR,
  claimAdminPassword,
  createAdminSession,
  createOrderTransaction,
  createProduct,
  deleteAdminSession,
  deleteProduct,
  getProductById,
  getSiteSettings,
  hasAdminPasswordConfigured,
  listOrders,
  listProducts,
  trackOrdersByQuery,
  updateOrderStatus,
  updateProduct,
  updateSiteSettings,
  verifyAdminPassword,
  verifyAdminSession,
} from './server/db.ts';
import {
  MEDICINE_CATEGORIES,
  ORDER_STATUSES,
  type CustomerSummary,
  type MedicineCategory,
  type OrderStatus,
  type SalesReport,
} from './src/types.ts';

const PORT = 3000;
const app = express();

app.use(express.json({ limit: '25mb' }));

interface AdminRequest extends Request {
  adminEmail?: string;
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

function requireAdmin(req: AdminRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const session = verifyAdminSession(token);
  if (!session) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.adminEmail = session.adminEmail;
  next();
}

const ALLOWED_IMAGE_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function hasValidImageMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  if (ext === 'jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === 'png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (ext === 'webp') {
    return (
      buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP'
    );
  }
  return false;
}

function saveBase64Image(
  prefix: string,
  mimeType: string,
  dataBase64: string,
  maxBytes: number,
): string {
  const normalizedMime = String(mimeType || '').toLowerCase().trim();
  const ext = ALLOWED_IMAGE_MIME[normalizedMime];
  if (!ext) {
    throw new Error('Only JPG, PNG, and WebP images are supported.');
  }

  const cleanBase64 = String(dataBase64 || '').replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0 || buffer.length > maxBytes) {
    throw new Error(`Image size must be between 1 byte and ${Math.round(maxBytes / (1024 * 1024))}MB.`);
  }
  if (!hasValidImageMagicBytes(buffer, ext)) {
    throw new Error('Uploaded file content does not match a valid image signature.');
  }

  const filename = `${prefix}-${crypto.randomUUID()}.${ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload path.');
  }
  fs.writeFileSync(targetPath, buffer);
  return `/uploads/${filename}`;
}

function sanitizeImageUrls(urls: unknown): string[] {
  if (!Array.isArray(urls)) return [];
  return urls
    .filter((u): u is string => typeof u === 'string')
    .map((u) => u.trim())
    .filter((u) => u.startsWith('/uploads/') || u.startsWith('/images/'))
    .slice(0, 8);
}

app.get('/uploads/:filename', (req: Request, res: Response) => {
  const rawName = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9._-]+$/.test(rawName)) {
    res.status(400).send('Invalid filename');
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, rawName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).send('Not found');
    return;
  }
  const ext = path.extname(resolved).toLowerCase();
  const mime =
    ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  res.setHeader('Content-Type', mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(resolved);
});

// Public Storefront APIs
app.get('/api/products', (_req: Request, res: Response) => {
  res.json({ products: listProducts() });
});

app.get('/api/settings', (_req: Request, res: Response) => {
  res.json(getSiteSettings());
});

app.post('/api/prescriptions/upload', (req: Request, res: Response) => {
  try {
    const { mimeType, dataBase64 } = req.body ?? {};
    const url = saveBase64Image('rx', String(mimeType || ''), String(dataBase64 || ''), 6 * 1024 * 1024);
    res.status(201).json({ url });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
  }
});

app.post('/api/orders', (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const customerName = String(body.customerName || '').trim();
    const customerPhone = String(body.customerPhone || '').trim();
    const deliveryAddress = String(body.deliveryAddress || '').trim();
    const notes = String(body.notes || '').trim().slice(0, 500);
    const prescriptionImageUrl =
      typeof body.prescriptionImageUrl === 'string' &&
      body.prescriptionImageUrl.startsWith('/uploads/')
        ? body.prescriptionImageUrl
        : null;

    if (customerName.length < 2 || customerName.length > 120) {
      res.status(400).json({ error: 'Please enter a valid customer name.' });
      return;
    }
    if (!/^[0-9+\-\s]{7,20}$/.test(customerPhone)) {
      res.status(400).json({ error: 'Please enter a valid phone number.' });
      return;
    }
    if (deliveryAddress.length < 6 || deliveryAddress.length > 400) {
      res.status(400).json({ error: 'Please provide a complete delivery address.' });
      return;
    }
    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 40) {
      res.status(400).json({ error: 'Order must contain at least one valid medicine item.' });
      return;
    }

    const items = body.items.map((item: { productId?: unknown; quantity?: unknown }) => ({
      productId: String(item.productId || '').trim(),
      quantity: Number(item.quantity),
    }));

    const order = createOrderTransaction({
      customerName,
      customerPhone,
      deliveryAddress,
      notes,
      prescriptionImageUrl,
      items,
    });

    res.status(201).json({ order });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Could not create order.' });
  }
});

app.get('/api/orders/track', (req: Request, res: Response) => {
  const queryText = String(req.query.query || '').trim();
  if (queryText.length < 4) {
    res.status(400).json({ error: 'Enter an Order Number (e.g. MP-2026-1001) or Phone Number.' });
    return;
  }
  const orders = trackOrdersByQuery(queryText);
  res.json({ orders });
});

// Admin Auth APIs
app.get('/api/admin/auth-status', (req: Request, res: Response) => {
  const configured = hasAdminPasswordConfigured();
  const token = extractBearerToken(req);
  const session = token ? verifyAdminSession(token) : null;
  res.json({
    configured,
    needsClaim: !configured,
    authenticated: Boolean(session),
    adminEmail: session?.adminEmail ?? null,
  });
});

app.post('/api/admin/claim', (req: Request, res: Response) => {
  if (hasAdminPasswordConfigured()) {
    res.status(403).json({ error: 'Admin password is already configured.' });
    return;
  }
  const email = String(req.body?.email || 'admin@msfriendsandco.com').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Enter a valid admin email address.' });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
    return;
  }

  const claimed = claimAdminPassword(email, password);
  if (!claimed) {
    res.status(403).json({ error: 'Admin password is already configured.' });
    return;
  }

  const token = createAdminSession(email);
  res.status(201).json({ token, adminEmail: email });
});

app.post('/api/admin/login', (req: Request, res: Response) => {
  if (!hasAdminPasswordConfigured()) {
    res.status(400).json({ error: 'Admin password has not been initialized yet.' });
    return;
  }
  const password = String(req.body?.password || '');
  const result = verifyAdminPassword(password);
  if (!result.valid) {
    res.status(401).json({ error: 'Invalid admin password.' });
    return;
  }
  const token = createAdminSession(result.email);
  res.json({ token, adminEmail: result.email });
});

app.post('/api/admin/logout', (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (token) {
    deleteAdminSession(token);
  }
  res.json({ ok: true });
});

// Admin Protected APIs
app.post('/api/admin/upload', requireAdmin, (req: AdminRequest, res: Response) => {
  try {
    const files = Array.isArray(req.body?.files) ? req.body.files : [];
    if (files.length === 0 || files.length > 6) {
      res.status(400).json({ error: 'Select between 1 and 6 product images.' });
      return;
    }
    const urls: string[] = [];
    for (const file of files) {
      const url = saveBase64Image(
        'med',
        String(file?.mimeType || ''),
        String(file?.dataBase64 || ''),
        8 * 1024 * 1024,
      );
      urls.push(url);
    }
    res.status(201).json({ urls });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Image upload failed.' });
  }
});

function validateProductPayload(body: Record<string, unknown>, isPartial = false) {
  const name = body.name !== undefined ? String(body.name).trim() : undefined;
  const genericName = body.genericName !== undefined ? String(body.genericName).trim() : undefined;
  const description = body.description !== undefined ? String(body.description).trim() : undefined;
  const manufacturer =
    body.manufacturer !== undefined ? String(body.manufacturer).trim() : undefined;
  const category = body.category !== undefined ? String(body.category).trim() : undefined;
  const originalPricePkr =
    body.originalPricePkr !== undefined ? Math.round(Number(body.originalPricePkr)) : undefined;
  const discountPricePkr =
    body.discountPricePkr === null || body.discountPricePkr === ''
      ? null
      : body.discountPricePkr !== undefined
        ? Math.round(Number(body.discountPricePkr))
        : undefined;
  const stock = body.stock !== undefined ? Math.round(Number(body.stock)) : undefined;
  const sku = body.sku !== undefined ? String(body.sku).trim() : undefined;
  const dosageForm = body.dosageForm !== undefined ? String(body.dosageForm).trim() : undefined;
  const requiresPrescription =
    body.requiresPrescription !== undefined ? Boolean(body.requiresPrescription) : undefined;
  const safetyInfo = body.safetyInfo !== undefined ? String(body.safetyInfo).trim() : undefined;
  const featured = body.featured !== undefined ? Boolean(body.featured) : undefined;
  const latest = body.latest !== undefined ? Boolean(body.latest) : undefined;
  const images = body.images !== undefined ? sanitizeImageUrls(body.images) : undefined;

  if (!isPartial) {
    if (!name || name.length < 2) throw new Error('Medicine name is required.');
    if (!manufacturer || manufacturer.length < 2) throw new Error('Manufacturer name is required.');
    if (!description || description.length < 6) throw new Error('Product description is required.');
    if (!category || !MEDICINE_CATEGORIES.includes(category as MedicineCategory)) {
      throw new Error('Select a valid medicine category.');
    }
    if (!Number.isFinite(originalPricePkr) || (originalPricePkr ?? 0) <= 0) {
      throw new Error('Original selling price in PKR must be greater than 0.');
    }
    if (!Number.isFinite(stock) || (stock ?? -1) < 0) {
      throw new Error('Stock availability must be 0 or greater.');
    }
  }

  if (
    category !== undefined &&
    !MEDICINE_CATEGORIES.includes(category as MedicineCategory)
  ) {
    throw new Error('Invalid medicine category.');
  }
  if (
    originalPricePkr !== undefined &&
    (!Number.isFinite(originalPricePkr) || originalPricePkr <= 0)
  ) {
    throw new Error('Original price must be a positive PKR amount.');
  }
  if (
    discountPricePkr !== undefined &&
    discountPricePkr !== null &&
    (!Number.isFinite(discountPricePkr) || discountPricePkr <= 0)
  ) {
    throw new Error('Discount price must be a positive PKR amount.');
  }
  if (
    discountPricePkr !== undefined &&
    discountPricePkr !== null &&
    originalPricePkr !== undefined &&
    discountPricePkr >= originalPricePkr
  ) {
    throw new Error('Discount price must be lower than original selling price.');
  }
  if (stock !== undefined && (!Number.isFinite(stock) || stock < 0)) {
    throw new Error('Stock must be 0 or greater.');
  }

  return {
    name,
    genericName: genericName ?? '',
    description,
    manufacturer,
    category: category as MedicineCategory | undefined,
    originalPricePkr,
    discountPricePkr,
    stock,
    sku: sku || `MP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    dosageForm: dosageForm || 'Standard Pack',
    requiresPrescription,
    safetyInfo:
      safetyInfo ||
      'Store in a cool, dry place below 25°C. Keep out of reach of children. Follow physician or pharmacist dosing instructions.',
    featured,
    latest,
    images,
  };
}

app.post('/api/admin/products', requireAdmin, (req: AdminRequest, res: Response) => {
  try {
    const validated = validateProductPayload((req.body ?? {}) as Record<string, unknown>, false);
    const created = createProduct({
      name: validated.name!,
      genericName: validated.genericName,
      description: validated.description!,
      manufacturer: validated.manufacturer!,
      category: validated.category!,
      originalPricePkr: validated.originalPricePkr!,
      discountPricePkr: validated.discountPricePkr ?? null,
      stock: validated.stock!,
      sku: validated.sku,
      dosageForm: validated.dosageForm,
      requiresPrescription: validated.requiresPrescription ?? false,
      safetyInfo: validated.safetyInfo,
      featured: validated.featured ?? false,
      latest: validated.latest ?? true,
      images:
        validated.images && validated.images.length > 0
          ? validated.images
          : ['/images/med_tablets_pack_1796644451563.jpg'],
    });
    res.status(201).json({ product: created });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid product data.' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, (req: AdminRequest, res: Response) => {
  try {
    const id = String(req.params.id || '');
    const existing = getProductById(id);
    if (!existing) {
      res.status(404).json({ error: 'Medicine product not found.' });
      return;
    }
    const validated = validateProductPayload((req.body ?? {}) as Record<string, unknown>, true);
    const effectiveOriginal = validated.originalPricePkr ?? existing.originalPricePkr;
    if (
      validated.discountPricePkr !== undefined &&
      validated.discountPricePkr !== null &&
      validated.discountPricePkr >= effectiveOriginal
    ) {
      res.status(400).json({ error: 'Discount price must be lower than original selling price.' });
      return;
    }
    const updated = updateProduct(id, validated);
    res.json({ product: updated });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed.' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, (req: AdminRequest, res: Response) => {
  const id = String(req.params.id || '');
  const deleted = deleteProduct(id);
  if (!deleted) {
    res.status(404).json({ error: 'Medicine product not found.' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/admin/orders', requireAdmin, (_req: AdminRequest, res: Response) => {
  res.json({ orders: listOrders() });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req: AdminRequest, res: Response) => {
  const id = String(req.params.id || '');
  const status = String(req.body?.status || '') as OrderStatus;
  if (!ORDER_STATUSES.includes(status)) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }
  const updated = updateOrderStatus(id, status);
  if (!updated) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  res.json({ order: updated });
});

app.get('/api/admin/customers', requireAdmin, (_req: AdminRequest, res: Response) => {
  const allOrders = listOrders();
  const byPhone = new Map<string, CustomerSummary>();
  for (const order of allOrders) {
    const key = order.customerPhone.replace(/\s+/g, '');
    const existing = byPhone.get(key);
    if (!existing) {
      byPhone.set(key, {
        customerPhone: order.customerPhone,
        customerName: order.customerName,
        deliveryAddress: order.deliveryAddress,
        orderCount: 1,
        totalSpentPkr: order.status === 'Cancelled' ? 0 : order.totalPkr,
        lastOrderAt: order.createdAt,
      });
    } else {
      existing.orderCount += 1;
      if (order.status !== 'Cancelled') {
        existing.totalSpentPkr += order.totalPkr;
      }
      if (order.createdAt > existing.lastOrderAt) {
        existing.lastOrderAt = order.createdAt;
        existing.customerName = order.customerName;
        existing.deliveryAddress = order.deliveryAddress;
      }
    }
  }
  res.json({ customers: Array.from(byPhone.values()) });
});

app.put('/api/admin/settings', requireAdmin, (req: AdminRequest, res: Response) => {
  const body = req.body ?? {};
  const next = updateSiteSettings({
    banner: body.banner,
    contact: body.contact,
  });
  res.json(next);
});

app.get('/api/admin/reports', requireAdmin, (_req: AdminRequest, res: Response) => {
  const products = listProducts();
  const orders = listOrders();

  let totalRevenuePkr = 0;
  let pendingOrders = 0;
  let deliveredOrders = 0;
  const revenueByCategory = new Map<string, number>();

  for (const order of orders) {
    if (order.status !== 'Cancelled') {
      totalRevenuePkr += order.totalPkr;
      for (const item of order.items) {
        revenueByCategory.set(
          item.category,
          (revenueByCategory.get(item.category) ?? 0) + item.lineTotalPkr,
        );
      }
    }
    if (order.status === 'Pending' || order.status === 'Verified' || order.status === 'Processing') {
      pendingOrders += 1;
    }
    if (order.status === 'Delivered') {
      deliveredOrders += 1;
    }
  }

  let lowStockProducts = 0;
  let outOfStockProducts = 0;
  const countByCategory = new Map<string, { count: number; totalStock: number }>();

  for (const p of products) {
    if (p.stock === 0) outOfStockProducts += 1;
    else if (p.stock <= 15) lowStockProducts += 1;

    const current = countByCategory.get(p.category) ?? { count: 0, totalStock: 0 };
    current.count += 1;
    current.totalStock += p.stock;
    countByCategory.set(p.category, current);
  }

  const categoryBreakdown = MEDICINE_CATEGORIES.map((category) => {
    const info = countByCategory.get(category) ?? { count: 0, totalStock: 0 };
    return {
      category,
      count: info.count,
      totalStock: info.totalStock,
      revenuePkr: revenueByCategory.get(category) ?? 0,
    };
  });

  const report: SalesReport = {
    totalRevenuePkr,
    totalOrders: orders.length,
    pendingOrders,
    deliveredOrders,
    lowStockProducts,
    outOfStockProducts,
    categoryBreakdown,
    recentOrders: orders.slice(0, 8),
  };

  res.json({ report });
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MS Friends & Co (msfriendsandco.com) server running on port ${PORT}`);
  });
}

startServer();
