import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ContactSettings,
  MedicineCategory,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  SiteBanner,
  SiteSettings,
} from '../src/types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'mubashir_pharma.db');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    generic_name TEXT NOT NULL,
    description TEXT NOT NULL,
    manufacturer TEXT NOT NULL,
    category TEXT NOT NULL,
    original_price_pkr INTEGER NOT NULL,
    discount_price_pkr INTEGER,
    stock INTEGER NOT NULL DEFAULT 0,
    sku TEXT NOT NULL,
    dosage_form TEXT NOT NULL,
    requires_prescription INTEGER NOT NULL DEFAULT 0,
    safety_info TEXT NOT NULL,
    featured INTEGER NOT NULL DEFAULT 0,
    latest INTEGER NOT NULL DEFAULT 0,
    images_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_number TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    delivery_address TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    prescription_image_url TEXT,
    items_json TEXT NOT NULL,
    subtotal_pkr INTEGER NOT NULL,
    delivery_fee_pkr INTEGER NOT NULL,
    total_pkr INTEGER NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS site_settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_credentials (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    email TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash TEXT PRIMARY KEY,
    admin_email TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

const DEFAULT_BANNER: SiteBanner = {
  eyebrow: 'DRAP-Compliant Licensed Dispensing · msfriendsandco.com',
  headline: 'Verified Pharmaceutical Care Delivered With Clinical Precision',
  subheadline:
    'MS Friends & Co supplies quality-assured tablets, capsules, syrups, sterile injectables, and medical equipment directly from licensed distributors across Pakistan.',
  primaryCtaText: 'Browse Medicines',
  promoNotice:
    'Free delivery on orders above PKR 3,000 · Valid prescription required for Rx-classified medicines',
  freeDeliveryThresholdPkr: 3000,
  deliveryFeePkr: 200,
};

const DEFAULT_CONTACT: ContactSettings = {
  phone: '03334773008',
  whatsapp: '03334773008',
  email: 'mussshi4u@gmail.com',
  address: 'MS Friends & Co Central Medical Plaza, Lahore, Pakistan',
  hours: 'Mon – Sun: 8:00 AM – 11:00 PM PKT',
  licenseNumber: 'PHARM-LIC-PK-84920',
};

function seedInitialData(): void {
  const now = new Date().toISOString();

  const bannerRow = db.prepare('SELECT key FROM site_settings WHERE key = ?').get('banner');
  if (!bannerRow) {
    db.prepare('INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, ?)').run(
      'banner',
      JSON.stringify(DEFAULT_BANNER),
      now,
    );
  }

  const contactRow = db.prepare('SELECT key FROM site_settings WHERE key = ?').get('contact');
  if (!contactRow) {
    db.prepare('INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, ?)').run(
      'contact',
      JSON.stringify(DEFAULT_CONTACT),
      now,
    );
  }

  const countRow = db.prepare('SELECT COUNT(*) as total FROM products').get() as { total: number };
  if (countRow.total === 0) {
    const initialProducts: Omit<Product, 'createdAt' | 'updatedAt'>[] = [
      {
        id: 'med-panadol-500',
        name: 'Panadol 500mg Film-Coated Tablets (20s)',
        genericName: 'Paracetamol 500mg',
        description:
          'Standard analgesic and antipyretic film-coated tablets for symptomatic relief of mild to moderate fever and headache as directed on pack labeling.',
        manufacturer: 'Haleon / GSK Pakistan',
        category: 'Tablets',
        originalPricePkr: 280,
        discountPricePkr: 250,
        stock: 145,
        sku: 'MP-TAB-001',
        dosageForm: '20 Film-Coated Tablets (2x10 Blister)',
        requiresPrescription: false,
        safetyInfo:
          'Do not exceed 4,000mg (8 tablets) in 24 hours. Do not combine with other paracetamol-containing medicines. Store below 25°C in a dry place.',
        featured: true,
        latest: false,
        images: ['/images/med_tablets_pack_1796644451563.jpg'],
      },
      {
        id: 'med-augmentin-625',
        name: 'Augmentin 625mg Duo Tablets (6s)',
        genericName: 'Amoxicillin 500mg + Clavulanic Acid 125mg',
        description:
          'Broad-spectrum beta-lactamase inhibitor antibacterial formulation dispensed strictly against a valid registered physician prescription.',
        manufacturer: 'GlaxoSmithKline Pakistan',
        category: 'Tablets',
        originalPricePkr: 760,
        discountPricePkr: 715,
        stock: 64,
        sku: 'MP-TAB-002',
        dosageForm: '6 Film-Coated Tablets',
        requiresPrescription: true,
        safetyInfo:
          'Prescription-only medicine. Complete the full prescribed course. Contraindicated in patients with penicillin hypersensitivity. Store below 25°C.',
        featured: true,
        latest: true,
        images: ['/images/med_tablets_pack_1796644451563.jpg'],
      },
      {
        id: 'med-risek-40',
        name: 'Risek 40mg Delayed-Release Capsules (14s)',
        genericName: 'Omeprazole 40mg',
        description:
          'Proton pump inhibitor gastro-resistant capsules formulated for gastric acid reduction under medical supervision.',
        manufacturer: 'Getz Pharma Pakistan',
        category: 'Capsules',
        originalPricePkr: 520,
        discountPricePkr: 485,
        stock: 92,
        sku: 'MP-CAP-003',
        dosageForm: '14 Gastro-Resistant Capsules',
        requiresPrescription: true,
        safetyInfo:
          'Swallow whole with water before meals; do not crush or chew. Consult a physician before prolonged daily use. Keep away from moisture.',
        featured: true,
        latest: false,
        images: ['/images/med_capsules_bottle_1796644451930.jpg'],
      },
      {
        id: 'med-amoxil-500',
        name: 'Amoxil 500mg Clinical Capsules (20s)',
        genericName: 'Amoxicillin Trihydrate 500mg',
        description:
          'Prescription oral penicillin-class antibacterial capsules verified with batch traceability and sealed blister protection.',
        manufacturer: 'GlaxoSmithKline Pakistan',
        category: 'Capsules',
        originalPricePkr: 440,
        discountPricePkr: null,
        stock: 58,
        sku: 'MP-CAP-004',
        dosageForm: '20 Hard Gelatin Capsules',
        requiresPrescription: true,
        safetyInfo:
          'Valid prescription required. Inform pharmacist of any beta-lactam antibiotic allergies prior to dispensing.',
        featured: false,
        latest: true,
        images: ['/images/med_capsules_bottle_1796644451930.jpg'],
      },
      {
        id: 'med-hydryllin-dm',
        name: 'Hydryllin DM Oral Syrup 120ml',
        genericName: 'Dextromethorphan + Aminophylline + Diphenhydramine',
        description:
          'Sugar-balanced clinical cough and bronchial congestion relief oral syrup supplied with graduated dosing cup.',
        manufacturer: 'The Searle Company Ltd',
        category: 'Syrups',
        originalPricePkr: 340,
        discountPricePkr: 310,
        stock: 80,
        sku: 'MP-SYR-005',
        dosageForm: '120ml Amber Glass Bottle',
        requiresPrescription: false,
        safetyInfo:
          'May cause drowsiness; avoid operating heavy machinery after dosing. Shake well before use. Keep tightly capped below 30°C.',
        featured: true,
        latest: false,
        images: ['/images/med_syrup_bottle_1796644453144.jpg'],
      },
      {
        id: 'med-ceftriaxone-1g',
        name: 'Rocephin 1g IV/IM Sterile Injection Vial',
        genericName: 'Ceftriaxone Sodium 1g',
        description:
          'Sterile parenteral cephalosporin powder for reconstitution in hospital or supervised clinical outpatient care.',
        manufacturer: 'Roche / Martin Dow',
        category: 'Injections',
        originalPricePkr: 1450,
        discountPricePkr: 1380,
        stock: 34,
        sku: 'MP-INJ-006',
        dosageForm: '1g Sterile Glass Vial + Diluent',
        requiresPrescription: true,
        safetyInfo:
          'Strictly for administration by qualified healthcare professionals. Requires verified prescription. Protect from light below 25°C.',
        featured: false,
        latest: true,
        images: ['/images/med_injection_vial_1796644452802.jpg'],
      },
      {
        id: 'med-betnovate-cream',
        name: 'Betnovate-N Dermatological Cream 15g',
        genericName: 'Betamethasone Valerate 0.1% + Neomycin 0.5%',
        description:
          'Topical corticosteroid and antibacterial dermatological cream for physician-directed inflammatory skin management.',
        manufacturer: 'GlaxoSmithKline Pakistan',
        category: 'Creams',
        originalPricePkr: 270,
        discountPricePkr: null,
        stock: 73,
        sku: 'MP-CRM-007',
        dosageForm: '15g Sealed Aluminum Tube',
        requiresPrescription: true,
        safetyInfo:
          'For external use only. Avoid application near eyes or on broken skin unless prescribed. Do not use under occlusive dressings without medical advice.',
        featured: false,
        latest: true,
        images: ['/images/med_cream_equipment_1796644453820.jpg'],
      },
      {
        id: 'med-ensure-nutrition',
        name: 'Ensure Complete Balanced Nutrition 400g',
        genericName: 'Multivitamin & Protein Clinical Nutrition',
        description:
          'Complete adult nutritional powder providing essential protein, calcium, vitamin D, and micronutrients for daily recovery support.',
        manufacturer: 'Abbott Laboratories',
        category: 'Healthcare Products',
        originalPricePkr: 2950,
        discountPricePkr: 2750,
        stock: 41,
        sku: 'MP-HCP-008',
        dosageForm: '400g Tin Canister (Vanilla)',
        requiresPrescription: false,
        safetyInfo:
          'Not for parenteral use. Suitable as supplemental nutrition; consult a clinician for specialized renal or diabetic dietary plans.',
        featured: true,
        latest: false,
        images: ['/images/med_capsules_bottle_1796644451930.jpg'],
      },
      {
        id: 'med-digital-thermometer-kit',
        name: 'Clinical Digital Fever Thermometer & Care Pack',
        genericName: 'CE-Certified Digital Clinical Thermometer',
        description:
          'Fast-readout 10-second waterproof clinical digital thermometer with fever memory recall and protective storage sleeve.',
        manufacturer: 'Rossmax Swiss Diagnostics',
        category: 'Medical Equipment',
        originalPricePkr: 1650,
        discountPricePkr: 1490,
        stock: 28,
        sku: 'MP-EQP-009',
        dosageForm: '1 Digital Unit + Battery + Case',
        requiresPrescription: false,
        safetyInfo:
          'Clean probe tip with 70% isopropyl alcohol before and after each reading. Keep battery compartment secured away from young children.',
        featured: true,
        latest: true,
        images: ['/images/med_cream_equipment_1796644453820.jpg'],
      },
      {
        id: 'med-pedialyte-ors',
        name: 'Pedialyte Oral Electrolyte Solution 500ml',
        genericName: 'Balanced Oral Rehydration Salts Solution',
        description:
          'Ready-to-use sterile oral rehydration fluid formulated to restore electrolytes and fluids in mild dehydration.',
        manufacturer: 'Abbott Laboratories',
        category: 'Other Pharmaceutical Products',
        originalPricePkr: 460,
        discountPricePkr: null,
        stock: 60,
        sku: 'MP-OTH-010',
        dosageForm: '500ml Tamper-Evident Bottle',
        requiresPrescription: false,
        safetyInfo:
          'Refrigerate after opening and discard unused portion after 48 hours. Seek immediate medical care for persistent dehydration.',
        featured: false,
        latest: true,
        images: ['/images/med_syrup_bottle_1796644453144.jpg'],
      },
    ];

    const insertStmt = db.prepare(`
      INSERT INTO products (
        id, name, generic_name, description, manufacturer, category,
        original_price_pkr, discount_price_pkr, stock, sku, dosage_form,
        requires_prescription, safety_info, featured, latest, images_json,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of initialProducts) {
      insertStmt.run(
        p.id,
        p.name,
        p.genericName,
        p.description,
        p.manufacturer,
        p.category,
        p.originalPricePkr,
        p.discountPricePkr,
        p.stock,
        p.sku,
        p.dosageForm,
        p.requiresPrescription ? 1 : 0,
        p.safetyInfo,
        p.featured ? 1 : 0,
        p.latest ? 1 : 0,
        JSON.stringify(p.images),
        now,
        now,
      );
    }
  }
}

seedInitialData();

function migrateDefaultBranding(): void {
  const now = new Date().toISOString();
  for (const key of ['banner', 'contact'] as const) {
    const row = db.prepare('SELECT value_json FROM site_settings WHERE key = ?').get(key) as
      | { value_json: string }
      | undefined;
    if (!row) continue;
    if (row.value_json.includes('MUBASHIR PHARMA') || row.value_json.includes('www.mubashir.com')) {
      const updatedJson = row.value_json
        .replaceAll('MUBASHIR PHARMA', 'MS Friends & Co')
        .replaceAll('www.mubashir.com', 'msfriendsandco.com');
      db.prepare('UPDATE site_settings SET value_json = ?, updated_at = ? WHERE key = ?').run(
        updatedJson,
        now,
        key,
      );
    }
  }
}

migrateDefaultBranding();

function mapProductRow(row: Record<string, unknown>): Product {
  let images: string[] = [];
  try {
    const parsed = JSON.parse(String(row.images_json || '[]'));
    if (Array.isArray(parsed)) {
      images = parsed.filter((u): u is string => typeof u === 'string' && u.length > 0);
    }
  } catch {
    images = [];
  }

  return {
    id: String(row.id),
    name: String(row.name),
    genericName: String(row.generic_name),
    description: String(row.description),
    manufacturer: String(row.manufacturer),
    category: String(row.category) as MedicineCategory,
    originalPricePkr: Number(row.original_price_pkr),
    discountPricePkr:
      row.discount_price_pkr === null || row.discount_price_pkr === undefined
        ? null
        : Number(row.discount_price_pkr),
    stock: Number(row.stock),
    sku: String(row.sku),
    dosageForm: String(row.dosage_form),
    requiresPrescription: Boolean(row.requires_prescription),
    safetyInfo: String(row.safety_info),
    featured: Boolean(row.featured),
    latest: Boolean(row.latest),
    images,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapOrderRow(row: Record<string, unknown>): Order {
  let items: OrderItem[] = [];
  try {
    const parsed = JSON.parse(String(row.items_json || '[]'));
    if (Array.isArray(parsed)) {
      items = parsed as OrderItem[];
    }
  } catch {
    items = [];
  }

  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    deliveryAddress: String(row.delivery_address),
    notes: String(row.notes || ''),
    prescriptionImageUrl: row.prescription_image_url ? String(row.prescription_image_url) : null,
    items,
    subtotalPkr: Number(row.subtotal_pkr),
    deliveryFeePkr: Number(row.delivery_fee_pkr),
    totalPkr: Number(row.total_pkr),
    status: String(row.status) as OrderStatus,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function listProducts(): Product[] {
  const rows = db
    .prepare('SELECT * FROM products ORDER BY featured DESC, latest DESC, created_at DESC')
    .all() as Record<string, unknown>[];
  return rows.map(mapProductRow);
}

export function getProductById(id: string): Product | null {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? mapProductRow(row) : null;
}

export function createProduct(
  input: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>,
): Product {
  const id = `med-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO products (
      id, name, generic_name, description, manufacturer, category,
      original_price_pkr, discount_price_pkr, stock, sku, dosage_form,
      requires_prescription, safety_info, featured, latest, images_json,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.name,
    input.genericName,
    input.description,
    input.manufacturer,
    input.category,
    input.originalPricePkr,
    input.discountPricePkr,
    input.stock,
    input.sku,
    input.dosageForm,
    input.requiresPrescription ? 1 : 0,
    input.safetyInfo,
    input.featured ? 1 : 0,
    input.latest ? 1 : 0,
    JSON.stringify(input.images),
    now,
    now,
  );
  return getProductById(id)!;
}

export function updateProduct(
  id: string,
  input: Partial<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>,
): Product | null {
  const existing = getProductById(id);
  if (!existing) return null;

  const merged = {
    name: input.name ?? existing.name,
    genericName: input.genericName ?? existing.genericName,
    description: input.description ?? existing.description,
    manufacturer: input.manufacturer ?? existing.manufacturer,
    category: input.category ?? existing.category,
    originalPricePkr: input.originalPricePkr ?? existing.originalPricePkr,
    discountPricePkr:
      input.discountPricePkr !== undefined ? input.discountPricePkr : existing.discountPricePkr,
    stock: input.stock ?? existing.stock,
    sku: input.sku ?? existing.sku,
    dosageForm: input.dosageForm ?? existing.dosageForm,
    requiresPrescription: input.requiresPrescription ?? existing.requiresPrescription,
    safetyInfo: input.safetyInfo ?? existing.safetyInfo,
    featured: input.featured ?? existing.featured,
    latest: input.latest ?? existing.latest,
    images: input.images ?? existing.images,
  };

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE products SET
      name = ?, generic_name = ?, description = ?, manufacturer = ?, category = ?,
      original_price_pkr = ?, discount_price_pkr = ?, stock = ?, sku = ?, dosage_form = ?,
      requires_prescription = ?, safety_info = ?, featured = ?, latest = ?, images_json = ?,
      updated_at = ?
    WHERE id = ?
  `).run(
    merged.name,
    merged.genericName,
    merged.description,
    merged.manufacturer,
    merged.category,
    merged.originalPricePkr,
    merged.discountPricePkr,
    merged.stock,
    merged.sku,
    merged.dosageForm,
    merged.requiresPrescription ? 1 : 0,
    merged.safetyInfo,
    merged.featured ? 1 : 0,
    merged.latest ? 1 : 0,
    JSON.stringify(merged.images),
    now,
    id,
  );

  return getProductById(id);
}

export function deleteProduct(id: string): boolean {
  const res = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  return res.changes > 0;
}

export function getSiteSettings(): SiteSettings {
  const bannerRow = db.prepare('SELECT value_json FROM site_settings WHERE key = ?').get('banner') as
    | { value_json: string }
    | undefined;
  const contactRow = db.prepare('SELECT value_json FROM site_settings WHERE key = ?').get('contact') as
    | { value_json: string }
    | undefined;

  return {
    banner: bannerRow ? (JSON.parse(bannerRow.value_json) as SiteBanner) : DEFAULT_BANNER,
    contact: contactRow ? (JSON.parse(contactRow.value_json) as ContactSettings) : DEFAULT_CONTACT,
  };
}

export function updateSiteSettings(settings: Partial<SiteSettings>): SiteSettings {
  const current = getSiteSettings();
  const now = new Date().toISOString();

  if (settings.banner) {
    const nextBanner = { ...current.banner, ...settings.banner };
    db.prepare(
      'INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at',
    ).run('banner', JSON.stringify(nextBanner), now);
  }

  if (settings.contact) {
    const nextContact = { ...current.contact, ...settings.contact };
    db.prepare(
      'INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at',
    ).run('contact', JSON.stringify(nextContact), now);
  }

  return getSiteSettings();
}

export function createOrderTransaction(input: {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  notes: string;
  prescriptionImageUrl: string | null;
  items: { productId: string; quantity: number }[];
}): Order {
  const settings = getSiteSettings();
  const now = new Date().toISOString();
  const id = `ord-${crypto.randomUUID().slice(0, 8)}`;

  db.exec('BEGIN IMMEDIATE;');
  try {
    const resolvedItems: OrderItem[] = [];
    let subtotalPkr = 0;
    let requiresPrescription = false;

    for (const reqItem of input.items) {
      const product = getProductById(reqItem.productId);
      if (!product) {
        throw new Error(`Product ${reqItem.productId} not found.`);
      }
      if (reqItem.quantity < 1 || !Number.isInteger(reqItem.quantity)) {
        throw new Error(`Invalid quantity for ${product.name}.`);
      }
      if (product.stock < reqItem.quantity) {
        throw new Error(`Insufficient stock for ${product.name} (${product.stock} available).`);
      }

      const unitPrice =
        product.discountPricePkr !== null && product.discountPricePkr < product.originalPricePkr
          ? product.discountPricePkr
          : product.originalPricePkr;

      if (product.requiresPrescription) {
        requiresPrescription = true;
      }

      const lineTotal = unitPrice * reqItem.quantity;
      subtotalPkr += lineTotal;

      resolvedItems.push({
        productId: product.id,
        productName: product.name,
        manufacturer: product.manufacturer,
        category: product.category,
        sku: product.sku,
        unitPricePkr: unitPrice,
        quantity: reqItem.quantity,
        lineTotalPkr: lineTotal,
        requiresPrescription: product.requiresPrescription,
        image: product.images[0] || '',
      });

      db.prepare('UPDATE products SET stock = stock - ?, updated_at = ? WHERE id = ?').run(
        reqItem.quantity,
        now,
        product.id,
      );
    }

    if (requiresPrescription && !input.prescriptionImageUrl) {
      throw new Error('A valid physician prescription image is required for Rx-classified medicines.');
    }

    const deliveryFeePkr =
      subtotalPkr >= settings.banner.freeDeliveryThresholdPkr ? 0 : settings.banner.deliveryFeePkr;
    const totalPkr = subtotalPkr + deliveryFeePkr;

    const countRow = db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number };
    const orderNumber = `MP-${new Date().getFullYear()}-${String(1001 + countRow.c)}`;

    db.prepare(`
      INSERT INTO orders (
        id, order_number, customer_name, customer_phone, delivery_address,
        notes, prescription_image_url, items_json, subtotal_pkr,
        delivery_fee_pkr, total_pkr, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      orderNumber,
      input.customerName,
      input.customerPhone,
      input.deliveryAddress,
      input.notes,
      input.prescriptionImageUrl,
      JSON.stringify(resolvedItems),
      subtotalPkr,
      deliveryFeePkr,
      totalPkr,
      'Pending',
      now,
      now,
    );

    db.exec('COMMIT;');
    const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    return mapOrderRow(created);
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

export function listOrders(): Order[] {
  const rows = db
    .prepare('SELECT * FROM orders ORDER BY created_at DESC')
    .all() as Record<string, unknown>[];
  return rows.map(mapOrderRow);
}

export function trackOrdersByQuery(queryText: string): Order[] {
  const normalized = queryText.trim().toLowerCase();
  if (!normalized) return [];

  const rows = db
    .prepare(
      'SELECT * FROM orders WHERE LOWER(order_number) = ? OR REPLACE(LOWER(customer_phone), \' \', \'\') = ? ORDER BY created_at DESC',
    )
    .all(normalized, normalized.replace(/\s+/g, '')) as Record<string, unknown>[];

  return rows.map(mapOrderRow);
}

export function updateOrderStatus(orderId: string, status: OrderStatus): Order | null {
  const now = new Date().toISOString();
  const res = db
    .prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?')
    .run(status, now, orderId);
  if (res.changes === 0) return null;

  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<
    string,
    unknown
  >;
  return mapOrderRow(row);
}

export function hasAdminPasswordConfigured(): boolean {
  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
    return true;
  }
  const row = db.prepare('SELECT id FROM admin_credentials WHERE id = 1').get();
  return Boolean(row);
}

export function claimAdminPassword(email: string, password: string): boolean {
  if (hasAdminPasswordConfigured()) {
    return false;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO admin_credentials (id, email, password_hash, salt, updated_at) VALUES (1, ?, ?, ?, ?)',
  ).run(email.trim().toLowerCase(), hash, salt, now);
  return true;
}

export function verifyAdminPassword(password: string): { valid: boolean; email: string } {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode && envPasscode.length > 0) {
    const a = Buffer.from(password);
    const b = Buffer.from(envPasscode);
    const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    return { valid, email: 'admin@msfriendsandco.com' };
  }

  const row = db
    .prepare('SELECT email, password_hash, salt FROM admin_credentials WHERE id = 1')
    .get() as { email: string; password_hash: string; salt: string } | undefined;

  if (!row) return { valid: false, email: '' };

  const derived = crypto.scryptSync(password, row.salt, 64);
  const stored = Buffer.from(row.password_hash, 'hex');
  const valid = derived.length === stored.length && crypto.timingSafeEqual(derived, stored);
  return { valid, email: row.email };
}

export function createAdminSession(adminEmail: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const now = new Date();
  const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(now.toISOString());
  db.prepare(
    'INSERT INTO admin_sessions (token_hash, admin_email, expires_at, created_at) VALUES (?, ?, ?, ?)',
  ).run(tokenHash, adminEmail, expires.toISOString(), now.toISOString());

  return token;
}

export function verifyAdminSession(token: string): { adminEmail: string } | null {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const row = db
    .prepare('SELECT admin_email, expires_at FROM admin_sessions WHERE token_hash = ?')
    .get(tokenHash) as { admin_email: string; expires_at: string } | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return { adminEmail: row.admin_email };
}

export function deleteAdminSession(token: string): void {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
}
