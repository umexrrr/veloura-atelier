import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./auth";
import { addDaysISO, getTodayISO } from "./utils";

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "veloura-data")
  : path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "veloura.db");

let dbInstance: DatabaseSync | null = null;

export function plainRow<T>(row: unknown): T {
  return Object.assign({}, row) as T;
}

export function plainRows<T>(rows: unknown[]): T[] {
  return rows.map((r) => Object.assign({}, r) as T);
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT,
      password_hash TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customer_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      email TEXT,
      birthday TEXT,
      loyalty_points INTEGER NOT NULL DEFAULT 0,
      favourite_staff_id TEXT,
      whatsapp_opt_in INTEGER NOT NULL DEFAULT 1,
      email_opt_in INTEGER NOT NULL DEFAULT 1,
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS admin_accounts (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL,
      last_login_at TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS staff (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      designation TEXT NOT NULL,
      experience_years INTEGER NOT NULL,
      specialization TEXT NOT NULL,
      bio TEXT NOT NULL,
      skills_json TEXT NOT NULL,
      achievements_json TEXT NOT NULL,
      certifications_json TEXT NOT NULL,
      training TEXT NOT NULL,
      photo_url TEXT NOT NULL,
      rating REAL NOT NULL DEFAULT 4.9,
      commission_percent REAL NOT NULL DEFAULT 15,
      weekly_holiday TEXT NOT NULL DEFAULT 'Monday',
      work_start TEXT NOT NULL DEFAULT '10:00',
      work_end TEXT NOT NULL DEFAULT '20:00',
      is_active INTEGER NOT NULL DEFAULT 1,
      is_featured INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS staff_schedules (
      id TEXT PRIMARY KEY,
      staff_id TEXT NOT NULL,
      day_of_week TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      is_off INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS service_categories (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT NOT NULL,
      price REAL NOT NULL,
      discounted_price REAL,
      duration_mins INTEGER NOT NULL,
      package_tag TEXT,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      FOREIGN KEY (category_id) REFERENCES service_categories(id)
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id TEXT PRIMARY KEY,
      booking_code TEXT UNIQUE NOT NULL,
      customer_id TEXT,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT,
      staff_id TEXT NOT NULL,
      service_ids_json TEXT NOT NULL,
      date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      duration_mins INTEGER NOT NULL,
      total_amount REAL NOT NULL,
      advance_paid REAL NOT NULL DEFAULT 0,
      payment_mode TEXT NOT NULL DEFAULT 'Pay at Salon',
      razorpay_payment_id TEXT,
      status TEXT NOT NULL,
      special_requests TEXT,
      offer_code TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (staff_id) REFERENCES staff(id)
    );

    CREATE TABLE IF NOT EXISTS membership_plans (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      tier TEXT NOT NULL,
      price REAL NOT NULL,
      discount_percent REAL NOT NULL,
      duration_days INTEGER NOT NULL,
      points_multiplier REAL NOT NULL DEFAULT 1,
      benefits_json TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS customer_memberships (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      plan_id TEXT NOT NULL,
      start_date TEXT NOT NULL,
      expiry_date TEXT NOT NULL,
      status TEXT NOT NULL,
      amount_paid REAL NOT NULL,
      payment_method TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES customer_profiles(id) ON DELETE CASCADE,
      FOREIGN KEY (plan_id) REFERENCES membership_plans(id)
    );

    CREATE TABLE IF NOT EXISTS loyalty_transactions (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      points INTEGER NOT NULL,
      transaction_type TEXT NOT NULL,
      description TEXT NOT NULL,
      reference_id TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES customer_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS offers (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      discount_label TEXT NOT NULL,
      discount_percent REAL NOT NULL DEFAULT 0,
      promo_code TEXT UNIQUE NOT NULL,
      valid_from TEXT NOT NULL,
      valid_until TEXT NOT NULL,
      terms TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS gallery (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      image_url TEXT NOT NULL,
      before_image_url TEXT,
      caption TEXT NOT NULL,
      is_featured INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      customer_email TEXT,
      booking_code TEXT,
      service_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      is_verified INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL,
      is_featured INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory_products (
      id TEXT PRIMARY KEY,
      sku TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      purchase_price REAL NOT NULL,
      selling_price REAL NOT NULL,
      stock_qty INTEGER NOT NULL DEFAULT 0,
      low_stock_threshold INTEGER NOT NULL DEFAULT 5,
      supplier_name TEXT NOT NULL,
      supplier_phone TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS stock_transactions (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      change_qty INTEGER NOT NULL,
      reason TEXT NOT NULL,
      reference_id TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES inventory_products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      invoice_number TEXT UNIQUE NOT NULL,
      appointment_id TEXT,
      customer_id TEXT,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      staff_id TEXT,
      subtotal REAL NOT NULL,
      discount_amount REAL NOT NULL DEFAULT 0,
      loyalty_redeemed_amount REAL NOT NULL DEFAULT 0,
      tax_percent REAL NOT NULL DEFAULT 18,
      tax_amount REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      paid_amount REAL NOT NULL DEFAULT 0,
      balance_due REAL NOT NULL DEFAULT 0,
      payment_status TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS invoice_items (
      id TEXT PRIMARY KEY,
      invoice_id TEXT NOT NULL,
      item_type TEXT NOT NULL,
      reference_id TEXT,
      staff_id TEXT,
      name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      total_price REAL NOT NULL,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      invoice_id TEXT NOT NULL,
      amount REAL NOT NULL,
      method TEXT NOT NULL,
      reference TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      expense_date TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS staff_commissions (
      id TEXT PRIMARY KEY,
      staff_id TEXT NOT NULL,
      invoice_id TEXT NOT NULL,
      service_amount REAL NOT NULL,
      commission_percent REAL NOT NULL,
      commission_amount REAL NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS whatsapp_templates (
      id TEXT PRIMARY KEY,
      event_key TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      template_body TEXT NOT NULL,
      trigger_hours_before INTEGER,
      is_enabled INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS automation_logs (
      id TEXT PRIMARY KEY,
      event_key TEXT NOT NULL,
      recipient_phone TEXT NOT NULL,
      message_preview TEXT NOT NULL,
      delivery_status TEXT NOT NULL,
      provider_message_id TEXT,
      error_detail TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS business_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS enquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_email TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details TEXT,
      created_at TEXT NOT NULL
    );
  `);
}

function seedDatabase(db: DatabaseSync) {
  const countRow = plainRow<{ cnt: number }>(
    db.prepare("SELECT COUNT(*) AS cnt FROM business_settings").get()
  );
  if (countRow.cnt > 0) return;

  const today = getTodayISO();
  const tomorrow = addDaysISO(today, 1);
  const yesterday = addDaysISO(today, -1);
  const nowISO = new Date().toISOString();

  db.exec("BEGIN");
  try {
    // 1. Settings
    const settings: Array<[string, string]> = [
      ["salon_name", "VELOURA ATELIER"],
      ["tagline", "Bespoke Hair, Clinical Skin & Modern Grooming"],
      ["gstin", "29AABCV4821K1Z5"],
      ["gst_enabled", "true"],
      ["gst_percent", "18"],
      ["address", "742, 100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038"],
      ["phone", "+91 98765 01234"],
      ["whatsapp_number", "919876501234"],
      ["email", "concierge@veloura.in"],
      ["business_hours", "Mon - Sun: 10:00 AM - 8:30 PM"],
      ["instagram_handle", "@veloura.atelier"],
      ["instagram_url", "https://instagram.com/veloura.atelier"],
      ["maps_query", "100 Feet Road Indiranagar Bengaluru"],
      ["cancellation_policy_hours", "4"],
      ["points_per_100", "5"],
      ["point_value_inr", "1"],
      ["birthday_bonus_points", "250"],
      ["referral_bonus_points", "200"],
      ["hero_headline", "Crafted Hair, Luminous Skin & Quiet Luxury."],
      [
        "hero_subheadline",
        "An intimate unisex salon house blending architectural hair artistry, clinical facials, bridal couture, and refined grooming.",
      ],
      [
        "about_story",
        "Founded as a calm sanctuary away from rushed salons, Veloura Atelier pairs international colour science with warm Indian hospitality.",
      ],
    ];
    const insSetting = db.prepare(
      "INSERT INTO business_settings (key, value) VALUES (?, ?)"
    );
    for (const [k, v] of settings) insSetting.run(k, v);

    // 2. Admin & Customer Users
    const insUser = db.prepare(
      "INSERT INTO users (id, email, role, full_name, phone, password_hash, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)"
    );
    const insAdmin = db.prepare(
      "INSERT INTO admin_accounts (id, user_id, display_name, email, role, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    );
    const insCust = db.prepare(
      "INSERT INTO customer_profiles (id, user_id, full_name, phone, email, birthday, loyalty_points, favourite_staff_id, whatsapp_opt_in, email_opt_in, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)"
    );

    insUser.run(
      "usr-owner",
      "owner@veloura.in",
      "owner_admin",
      "Anika Deshmukh",
      "9876501234",
      hashPassword("VelouraAdmin@2026"),
      nowISO
    );
    insAdmin.run(
      "adm-1",
      "usr-owner",
      "Anika Deshmukh",
      "owner@veloura.in",
      "owner_admin",
      nowISO
    );

    insUser.run(
      "usr-desk",
      "desk@veloura.in",
      "reception_staff",
      "Priya Nair",
      "9876501235",
      hashPassword("VelouraDesk@2026"),
      nowISO
    );
    insAdmin.run(
      "adm-2",
      "usr-desk",
      "Priya Nair",
      "desk@veloura.in",
      "reception_staff",
      nowISO
    );

    const demoCustomers = [
      {
        uid: "usr-c1",
        cid: "cust-1",
        name: "Ishita Rao",
        phone: "9876543210",
        email: "ishita@example.com",
        bday: "1996-11-28",
        pts: 640,
        fav: "sty-2",
        notes: "Prefers warm caramel gloss and sulfate-free cleanser.",
      },
      {
        uid: "usr-c2",
        cid: "cust-2",
        name: "Rohan Deshmukh",
        phone: "9820112233",
        email: "rohan@example.com",
        bday: "1993-05-14",
        pts: 310,
        fav: "sty-3",
        notes: "Mid taper fade + warm towel beard finish.",
      },
      {
        uid: "usr-c3",
        cid: "cust-3",
        name: "Nandini Joshi",
        phone: "9910445566",
        email: "nandini@example.com",
        bday: "1998-08-22",
        pts: 480,
        fav: "sty-1",
        notes: "Curtain bangs maintenance every 6 weeks.",
      },
      {
        uid: "usr-c4",
        cid: "cust-4",
        name: "Siddharth Mehta",
        phone: "9811778899",
        email: "siddharth@example.com",
        bday: "1991-02-10",
        pts: 190,
        fav: "sty-4",
        notes: "Sensitive skin, fragrance-free serums preferred.",
      },
    ];
    const guestPwHash = hashPassword("Guest@2026");
    for (const c of demoCustomers) {
      insUser.run(c.uid, c.email, "customer", c.name, c.phone, guestPwHash, nowISO);
      insCust.run(
        c.cid,
        c.uid,
        c.name,
        c.phone,
        c.email,
        c.bday,
        c.pts,
        c.fav,
        c.notes,
        nowISO
      );
    }

    // 3. Service Categories (All 9 Required Categories)
    const categories = [
      ["cat-1", "Haircut and Styling", "haircut-and-styling", "Precision cuts, editorial blowouts, and restorative styling.", 1],
      ["cat-2", "Hair Colour and Treatments", "hair-colour-and-treatments", "Lived-in balayage, ammonia-free colour, keratin & bond repair.", 2],
      ["cat-3", "Facial and Skincare", "facial-and-skincare", "Clinical glass-skin facials, barrier repair, and lymphatic sculpting.", 3],
      ["cat-4", "Makeup", "makeup", "Soft-glam evening, party, and editorial complexion artistry.", 4],
      ["cat-5", "Bridal Makeup", "bridal-makeup", "Couture HD & airbrush bridal packages in our private suite.", 5],
      ["cat-6", "Manicure and Pedicure", "manicure-and-pedicure", "Russian e-file cuticle care, builder gel, and rose-quartz spa rituals.", 6],
      ["cat-7", "Waxing", "waxing", "Gentle strip-free botanical hard wax & soothing aloe care.", 7],
      ["cat-8", "Spa and Relaxation", "spa-and-relaxation", "Moroccan scalp spas, aromatherapy head & shoulder massages.", 8],
      ["cat-9", "Men's Grooming", "mens-grooming", "Tailored fades, hot-towel straight-razor shaves, and beard architecture.", 9],
    ] as const;

    const insCat = db.prepare(
      "INSERT INTO service_categories (id, name, slug, description, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)"
    );
    for (const c of categories) insCat.run(...c);

    // 4. Services (18 Realistic Services)
    const services = [
      ["srv-1", "cat-1", "Signature Precision Haircut & Blowout", "Face-framing consultation, detox scalp wash, keratin mask, and bouncy salon blowout.", "/images/service-hair.jpg", 1200, 999, 45, "Bestseller", 1],
      ["srv-2", "cat-1", "Red-Carpet Waves & Silk Press", "Thermal-protected sculpted waves or mirror-sleek silk finish for special evenings.", "/images/service-hair.jpg", 1500, null, 45, null, 0],
      ["srv-3", "cat-2", "Dimensional Balayage & Olaplex Gloss", "Hand-painted sun-lit ribbons finished with bond-building glaze for zero brassiness.", "/images/transform-after.jpg", 6500, 5499, 150, "Signature", 1],
      ["srv-4", "cat-2", "Keratin Silk Frizz-Control Ritual", "Formaldehyde-free smoothing infusion delivering humidity resistance for up to 16 weeks.", "/images/service-hair.jpg", 5200, 4499, 120, "Value Combo", 1],
      ["srv-5", "cat-2", "Ammonia-Free Global Rich Colour", "Botanical plant-pigment coverage from root to tip with luminosity lock mask.", "/images/transform-after.jpg", 3600, null, 90, null, 0],
      ["srv-6", "cat-3", "Hydra-Glow Glass Skin Facial", "Ultrasonic pore detox, hyaluronic cryo-infusion, LED therapy & lymphatic sculpting.", "/images/service-skin.jpg", 3200, 2799, 60, "Bestseller", 1],
      ["srv-7", "cat-3", "24K Gold & Vitamin-C Radiance Therapy", "Enzyme polish and collagen peptide mask designed for immediate pre-event glow.", "/images/service-skin.jpg", 2600, null, 60, null, 0],
      ["srv-8", "cat-4", "Soft-Glam Party & Reception Makeup", "Breathable skin-like HD base, custom lash placement, and sculpted hair styling.", "/images/service-bridal.jpg", 4500, 3999, 90, null, 1],
      ["srv-9", "cat-4", "Editorial Photoshoot Makeup", "Camera-ready satin complexion and tailored hair styling for shoots and events.", "/images/service-bridal.jpg", 5500, null, 90, null, 0],
      ["srv-10", "cat-5", "Veloura Couture Airbrush Bridal Suite", "HD airbrush bridal makeup, traditional/modern hair, draping & pre-bridal trial.", "/images/service-bridal.jpg", 18000, 14999, 180, "Bridal Package", 1],
      ["srv-11", "cat-5", "Engagement & Sangeet Luxe Look", "Dewy luminous glam, floral or pearl hair artistry, and touch-up kit.", "/images/service-bridal.jpg", 9500, 8499, 120, "Bridal Package", 0],
      ["srv-12", "cat-6", "Russian Gel Manicure & Chrome Accent", "E-file cuticle refinement, strengthening builder gel, and custom French or chrome art.", "/images/service-nails.jpg", 1800, 1499, 60, "Bestseller", 1],
      ["srv-13", "cat-6", "Rose-Quartz Spa Pedicure", "Warm mineral soak, callus renewal, hot-stone calf ritual, and long-wear gel colour.", "/images/service-nails.jpg", 1600, null, 50, null, 0],
      ["srv-14", "cat-7", "Botanical Rica Full-Body Waxing", "Low-temperature Mediterranean white chocolate & aloe wax for sensitive skin.", "/images/service-skin.jpg", 2200, 1899, 60, "Combo", 0],
      ["srv-15", "cat-7", "Precision Facial & Brow Hard-Wax Sculpt", "Gentle chamomile bead wax shaping for brows, upper lip, and sideburns.", "/images/service-skin.jpg", 650, null, 25, null, 0],
      ["srv-16", "cat-8", "Moroccan Argan & Rosemary Scalp Spa", "Warm essential oil acupressure massage, micro-mist steam, and deep follicle nourishment.", "/images/service-skin.jpg", 1500, 1299, 45, "Relaxation", 1],
      ["srv-17", "cat-8", "Aromatherapy Stress-Relief Head & Shoulder Ritual", "45-minute warm bergamot and lavender tension-release massage.", "/images/hero-salon.jpg", 1300, null, 45, null, 0],
      ["srv-18", "cat-9", "Executive Men's Cut & Beard Architecture", "Precision skin fade or scissor cut, hot-towel straight-razor beard sculpt & charcoal mist.", "/images/service-grooming.jpg", 950, 799, 50, "Bestseller", 1],
    ] as const;

    const insSrv = db.prepare(
      "INSERT INTO services (id, category_id, name, description, image_url, price, discounted_price, duration_mins, package_tag, is_featured, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)"
    );
    for (const s of services) insSrv.run(...s, nowISO);

    // 5. Staff Profiles (6 Members)
    const staffRows = [
      [
        "sty-1",
        "Aarav Kapoor",
        "Creative Hair Director",
        11,
        "Architectural Cuts & Editorial Texture",
        "Trained in London and Mumbai, Aarav leads Veloura's hair design philosophy focused on effortless movement and bone-structure harmony.",
        JSON.stringify(["Precision Bobs", "Textured Layers", "Editorial Blowouts", "Curly Hair Shaping"]),
        JSON.stringify(["Vogue India Hair Stylist Finalist 2024", "1,200+ Signature Restyles"]),
        JSON.stringify(["Vidal Sassoon Academy Diploma", "Kerastase Hair Science Certified"]),
        "London Vidal Sassoon Creative Cutting Intensive",
        "/images/service-hair.jpg",
        4.9,
        18,
        "Monday",
        "10:00",
        "19:30",
        1,
        1,
      ],
      [
        "sty-2",
        "Meera Nair",
        "Master Colourist & Bond Specialist",
        9,
        "Lived-In Balayage & Colour Correction",
        "Meera crafts low-maintenance dimension, glossy brunettes, and seamless grey blending while preserving cuticle strength.",
        JSON.stringify(["Dimensional Balayage", "Gloss Toning", "Colour Correction", "Keratin Silk"]),
        JSON.stringify(["L'Oréal Colour Trophy Regional Winner", "98% Client Retention"]),
        JSON.stringify(["Olaplex Master Educator", "Wella Master Colour Expert"]),
        "Milan Botanical Pigments & Bond Chemistry Workshop",
        "/images/transform-after.jpg",
        4.9,
        20,
        "Tuesday",
        "10:30",
        "20:00",
        1,
        1,
      ],
      [
        "sty-3",
        "Kabir Malhotra",
        "Lead Men's Grooming Architect",
        8,
        "Skin Fades & Beard Sculpting",
        "Combining classic straight-razor craft with modern proportion, Kabir tailors sharp executive looks and groom packages.",
        JSON.stringify(["Skin & Taper Fades", "Beard Architecture", "Hot-Towel Shave", "Groom Makeovers"]),
        JSON.stringify(["GQ Best Grooming Lounge Feature", "500+ Groom Suites Styled"]),
        JSON.stringify(["Truefitt Master Barbering Cert", "Dermal Scalp Hygiene Certified"]),
        "Tokyo Precision Scissor-Over-Comb Residency",
        "/images/service-grooming.jpg",
        4.8,
        16,
        "Wednesday",
        "10:00",
        "20:00",
        1,
        1,
      ],
      [
        "sty-4",
        "Ananya Verma",
        "Clinical Skin & Spa Lead",
        7,
        "Glass-Skin Facials & Barrier Repair",
        "Ananya merges non-invasive dermal technology with lymphatic facial sculpting for calm, visibly luminous skin.",
        JSON.stringify(["Hydra-Glow Facials", "LED Phototherapy", "Lymphatic Lift", "Moroccan Scalp Spa"]),
        JSON.stringify(["CIDESCO Distinction Graduate", "Featured Spa Therapist 2025"]),
        JSON.stringify(["CIDESCO International Aesthetics", "Dermalogica Skin Expert"]),
        "Seoul Clinical Barrier & Cryo-Facial Fellowship",
        "/images/service-skin.jpg",
        4.9,
        15,
        "Thursday",
        "10:00",
        "19:30",
        1,
        1,
      ],
      [
        "sty-5",
        "Riya Sharma",
        "Bridal Couture & Makeup Artist",
        8,
        "Soft-Glam Bridal & Airbrush HD",
        "Known for skin-first luminous bridal looks that stay weightless through every ceremony from haldi to reception.",
        JSON.stringify(["Airbrush Bridal", "Soft-Glam Reception", "Saree & Veil Draping", "Editorial Skin"]),
        JSON.stringify(["300+ Brides Styled Across India", "Harper's Bazaar Bridal Pick"]),
        JSON.stringify(["MAC Pro Masterclass", "Templu Airbrush Certified"]),
        "Paris Couture Complexion & Lighting Artistry",
        "/images/service-bridal.jpg",
        5.0,
        22,
        "Monday",
        "10:00",
        "20:00",
        1,
        1,
      ],
      [
        "sty-6",
        "Tara Kulkarni",
        "Senior Nail & Spa Artist",
        6,
        "Russian Gel & Minimal Nail Couture",
        "Tara specializes in clean structural builder-gel manicures, delicate pearl-chrome art, and restorative spa pedicures.",
        JSON.stringify(["Russian Manicure", "Builder Gel Overlay", "Minimal Nail Art", "Spa Pedicure"]),
        JSON.stringify(["NailPro Asia Top 10 Minimalist"]),
        JSON.stringify(["CND Master Nail Technician", "Biosculpture Gel Certified"]),
        "Seoul Structural Gel & Nail Health Certification",
        "/images/service-nails.jpg",
        4.8,
        15,
        "Tuesday",
        "11:00",
        "20:00",
        1,
        0,
      ],
    ] as const;

    const insStaff = db.prepare(
      "INSERT INTO staff (id, name, designation, experience_years, specialization, bio, skills_json, achievements_json, certifications_json, training, photo_url, rating, commission_percent, weekly_holiday, work_start, work_end, is_active, is_featured, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    const insSched = db.prepare(
      "INSERT INTO staff_schedules (id, staff_id, day_of_week, start_time, end_time, is_off) VALUES (?, ?, ?, ?, ?, ?)"
    );
    const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    for (const st of staffRows) {
      insStaff.run(...st, nowISO);
      for (const day of weekdays) {
        insSched.run(
          `sch-${st[0]}-${day}`,
          st[0],
          day,
          st[14],
          st[15],
          day === st[13] ? 1 : 0
        );
      }
    }

    // 6. Membership Plans
    const plans = [
      [
        "plan-silver",
        "Silver Atelier",
        "Silver",
        1499,
        5,
        180,
        1.0,
        JSON.stringify([
          "5% instant discount on all services",
          "Complimentary birthday blow-dry or beard sculpt",
          "5 loyalty points per ₹100 spent",
          "Early access to seasonal offers",
        ]),
      ],
      [
        "plan-gold",
        "Gold Reserve",
        "Gold",
        3499,
        10,
        365,
        1.5,
        JSON.stringify([
          "10% instant discount on all services & combos",
          "Priority weekend appointment slots",
          "1.5x bonus loyalty points on every visit",
          "250 birthday bonus points + exclusive festive previews",
        ]),
      ],
      [
        "plan-platinum",
        "Platinum Privé",
        "Platinum",
        6999,
        15,
        365,
        2.0,
        JSON.stringify([
          "15% instant discount on all services & retail",
          "Priority private suite & director stylists",
          "2x loyalty points + complimentary monthly Moroccan Scalp Spa",
          "Exclusive bridal & family privilege passes",
        ]),
      ],
    ] as const;

    const insPlan = db.prepare(
      "INSERT INTO membership_plans (id, name, tier, price, discount_percent, duration_days, points_multiplier, benefits_json, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)"
    );
    for (const p of plans) insPlan.run(...p);

    // Active Gold Membership for Ishita Rao
    db.prepare(
      "INSERT INTO customer_memberships (id, customer_id, plan_id, start_date, expiry_date, status, amount_paid, payment_method, created_at) VALUES (?, ?, ?, ?, ?, 'Active', ?, 'UPI', ?)"
    ).run("cmem-1", "cust-1", "plan-gold", addDaysISO(today, -30), addDaysISO(today, 335), 3499, nowISO);

    // Loyalty Transactions
    const insLoy = db.prepare(
      "INSERT INTO loyalty_transactions (id, customer_id, points, transaction_type, description, reference_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    insLoy.run("loy-1", "cust-1", 390, "earn", "Earned from Dimensional Balayage & Gloss", "INV-2026-101", nowISO);
    insLoy.run("loy-2", "cust-1", 250, "birthday", "Gold Reserve Birthday Bonus", null, nowISO);
    insLoy.run("loy-3", "cust-2", 200, "referral", "Referral reward: Vikram Khanna", null, nowISO);

    // 7. Special Offers
    const offers = [
      ["off-1", "Winter Glass-Skin & Gloss Edit", "Seasonal Discount", "Save 15% when booking a Hydra-Glow Facial with any Haircut or Blowout.", "15% OFF", 15, "GLOW15", yesterday, addDaysISO(today, 45), "Valid Monday-Friday. Cannot be combined with bridal packages."],
      ["off-2", "Festive Radiance Suite", "Festival Offer", "Celebrate with 20% off Soft-Glam Makeup + Russian Gel Manicure.", "20% OFF", 20, "FESTIVE20", today, addDaysISO(today, 30), "Pre-booking 24 hours in advance required."],
      ["off-3", "Couture Bridal Early-Bird", "Bridal Package", "Complimentary pre-bridal trial + 10% off Veloura Couture Airbrush Bridal Suite.", "10% OFF + Trial", 10, "BRIDAL10", today, addDaysISO(today, 90), "Valid on full bridal suite reservations confirmed with 25% advance."],
      ["off-4", "His & Hers Weekend Ritual", "Combo Services", "Executive Cut & Beard Sculpt + Signature Precision Cut & Blowout combo.", "15% OFF", 15, "COUPLE15", today, addDaysISO(today, 60), "Both appointments must be scheduled on the same day."],
    ] as const;

    const insOffer = db.prepare(
      "INSERT INTO offers (id, title, category, description, discount_label, discount_percent, promo_code, valid_from, valid_until, terms, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)"
    );
    for (const o of offers) insOffer.run(...o);

    // 8. Gallery (All 7 Categories + Before/After)
    const galleryRows = [
      ["gal-1", "Honey-Caramel Dimensional Balayage", "Hair Transformations", "/images/transform-after.jpg", "/images/transform-before.jpg", "4-hour colour correction & Olaplex gloss transformation by Meera Nair.", 1],
      ["gal-2", "Soft-Glam Pearl Bridal Updo", "Bridal Makeup", "/images/service-bridal.jpg", null, "Airbrush dewy skin & sculptural pearl wave updo by Riya Sharma.", 1],
      ["gal-3", "Warm Ivory & Brass Sanctuary", "Salon Interior", "/images/hero-salon.jpg", null, "Sunlit travertine styling stations at our Indiranagar flagship.", 1],
      ["gal-4", "Espresso Silk Waves", "Hair Colour", "/images/service-hair.jpg", null, "Rich botanical gloss and precision layer movement by Aarav Kapoor.", 1],
      ["gal-5", "Glass-Skin Cryo & LED Suite", "Skincare", "/images/service-skin.jpg", null, "Private facial suite featuring botanical serums and organic linen.", 0],
      ["gal-6", "Blush-Nude Russian Gel Manicure", "Nail Art", "/images/service-nails.jpg", null, "Builder-gel overlay with sheer blush finish by Tara Kulkarni.", 1],
      ["gal-7", "Executive Fade & Beard Detail", "Makeup Looks", "/images/service-grooming.jpg", null, "Sharp grooming and editorial camera-ready skin finish.", 0],
    ] as const;

    const insGal = db.prepare(
      "INSERT INTO gallery (id, title, category, image_url, before_image_url, caption, is_featured, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    for (const g of galleryRows) insGal.run(...g, nowISO);

    // 9. Reviews (5 Approved + 1 Pending)
    const reviewsRows = [
      ["rev-1", "Ishita Rao", "ishita@example.com", "VLR-1041", "Dimensional Balayage & Olaplex Gloss", 5, "Meera rescued my brassy hair into the softest honey-caramel ribbons without any dryness. The travertine space feels like a luxury spa.", 1, "Approved", 1],
      ["rev-2", "Rohan Deshmukh", "rohan@example.com", "VLR-1042", "Executive Men's Cut & Beard Architecture", 5, "Kabir's attention to proportion is unmatched. Hot towel shave and beard line-up looked crisp for days.", 1, "Approved", 1],
      ["rev-3", "Nandini Joshi", "nandini@example.com", "VLR-1043", "Signature Precision Haircut & Blowout", 5, "Aarav listened carefully before touching a single strand. Best layered blowout I have had in Bengaluru.", 1, "Approved", 1],
      ["rev-4", "Meghna Iyer", "meghna@example.com", null, "Veloura Couture Airbrush Bridal Suite", 5, "Riya kept my skin glowing naturally for 14 hours straight through pheras and reception. Worth every rupee.", 1, "Approved", 1],
      ["rev-5", "Siddharth Mehta", "siddharth@example.com", "VLR-1044", "Hydra-Glow Glass Skin Facial", 4, "Zero redness afterwards—my skin barrier felt calm and hydrated immediately.", 1, "Approved", 0],
      ["rev-6", "Kavya Menon", "kavya@example.com", null, "Russian Gel Manicure & Chrome Accent", 5, "Cleanest cuticle work ever and the blush chrome shade is gorgeous!", 0, "Pending", 0],
    ] as const;

    const insRev = db.prepare(
      "INSERT INTO reviews (id, customer_name, customer_email, booking_code, service_name, rating, comment, is_verified, status, is_featured, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    for (const r of reviewsRows) insRev.run(...r, nowISO);

    // 10. Appointments
    const aptRows = [
      ["apt-1", "VLR-1041", "cust-1", "Ishita Rao", "9876543210", "ishita@example.com", "sty-2", JSON.stringify(["srv-3"]), yesterday, "11:00", 150, 5499, 0, "Pay at Salon", "Completed", "Warm caramel tones.", null],
      ["apt-2", "VLR-1042", "cust-2", "Rohan Deshmukh", "9820112233", "rohan@example.com", "sty-3", JSON.stringify(["srv-18", "srv-16"]), today, "11:30", 95, 2098, 0, "Pay at Salon", "Confirmed", "Mid fade + scalp spa.", null],
      ["apt-3", "VLR-1043", "cust-3", "Nandini Joshi", "9910445566", "nandini@example.com", "sty-1", JSON.stringify(["srv-1"]), today, "14:30", 45, 999, 0, "Pay at Salon", "Pending", "Curtain bangs trim.", null],
      ["apt-4", "VLR-1044", "cust-4", "Siddharth Mehta", "9811778899", "siddharth@example.com", "sty-4", JSON.stringify(["srv-6"]), today, "16:30", 60, 2799, 500, "UPI Advance", "Confirmed", "Fragrance-free products.", "GLOW15"],
      ["apt-5", "VLR-1045", null, "Aanya Sen", "9765001122", "aanya@example.com", "sty-6", JSON.stringify(["srv-12", "srv-13"]), tomorrow, "12:00", 110, 3099, 0, "Pay at Salon", "Rescheduled", "Moved to afternoon slot.", null],
      ["apt-6", "VLR-1046", null, "Devansh Malhotra", "9818002211", null, "sty-3", JSON.stringify(["srv-18"]), yesterday, "17:00", 50, 799, 0, "Pay at Salon", "Cancelled", "Travel delay.", null],
    ] as const;

    const insApt = db.prepare(
      "INSERT INTO appointments (id, booking_code, customer_id, customer_name, customer_phone, customer_email, staff_id, service_ids_json, date, time_slot, duration_mins, total_amount, advance_paid, payment_mode, status, special_requests, offer_code, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    for (const a of aptRows) insApt.run(...a, nowISO);

    // 11. Inventory Products
    const invRows = [
      ["prd-1", "VLR-KERA-01", "Kerastase Elixir Ultime Oil (100ml)", "Kerastase", 1850, 2950, 14, 5, "Luxe Beauty Distributors", "9820198201"],
      ["prd-2", "VLR-OLAP-03", "Olaplex No.3 Hair Perfector (100ml)", "Olaplex", 1950, 3100, 3, 5, "ProHair India", "9811122233"],
      ["prd-3", "VLR-SKIN-02", "Hyaluronic Barrier Glow Serum (30ml)", "Veloura Botanicals", 980, 1850, 11, 4, "Aura Formulations", "9900112233"],
      ["prd-4", "VLR-BARB-04", "Cedarwood & Argan Beard Balm", "Veloura Grooming", 450, 950, 2, 5, "Aura Formulations", "9900112233"],
      ["prd-5", "VLR-NAIL-05", "Botanical Cuticle Elixir Dropper", "CND", 420, 890, 18, 6, "NailCraft Supply", "9845098450"],
      ["prd-6", "VLR-SCAL-06", "Moroccan Rosemary Scalp Tonic", "Veloura Botanicals", 680, 1350, 9, 4, "Aura Formulations", "9900112233"],
    ] as const;

    const insPrd = db.prepare(
      "INSERT INTO inventory_products (id, sku, name, brand, purchase_price, selling_price, stock_qty, low_stock_threshold, supplier_name, supplier_phone, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)"
    );
    for (const p of invRows) insPrd.run(...p);

    db.prepare(
      "INSERT INTO stock_transactions (id, product_id, change_qty, reason, reference_id, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).run("stk-1", "prd-1", -1, "Retail Sale (POS)", "INV-2026-101", nowISO);

    // 12. Invoices, Items, Payments, Commissions
    const insInv = db.prepare(
      "INSERT INTO invoices (id, invoice_number, appointment_id, customer_id, customer_name, customer_phone, staff_id, subtotal, discount_amount, loyalty_redeemed_amount, tax_percent, tax_amount, total_amount, paid_amount, balance_due, payment_status, payment_method, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    const insInvItem = db.prepare(
      "INSERT INTO invoice_items (id, invoice_id, item_type, reference_id, staff_id, name, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    const insPay = db.prepare(
      "INSERT INTO payments (id, invoice_id, amount, method, reference, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    );
    const insComm = db.prepare(
      "INSERT INTO staff_commissions (id, staff_id, invoice_id, service_amount, commission_percent, commission_amount, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );

    // Invoice 1 (Paid)
    insInv.run("inv-1", "INV-2026-101", "apt-1", "cust-1", "Ishita Rao", "9876543210", "sty-2", 8449, 550, 0, 18, 1422, 9321, 9321, 0, "Paid", "UPI", yesterday);
    insInvItem.run("ii-1", "inv-1", "service", "srv-3", "sty-2", "Dimensional Balayage & Olaplex Gloss", 1, 5499, 5499);
    insInvItem.run("ii-2", "inv-1", "product", "prd-1", "sty-2", "Kerastase Elixir Ultime Oil (100ml)", 1, 2950, 2950);
    insPay.run("pay-1", "inv-1", 9321, "UPI", "UPI-8829104", yesterday);
    insComm.run("com-1", "sty-2", "inv-1", 5499, 20, 1100, yesterday);

    // Invoice 2 (Partial Payment demo!)
    insInv.run("inv-2", "INV-2026-102", null, "cust-2", "Rohan Deshmukh", "9820112233", "sty-3", 2799, 0, 0, 18, 504, 3303, 2000, 1303, "Partial", "Split", nowISO);
    insInvItem.run("ii-3", "inv-2", "service", "srv-6", "sty-4", "Hydra-Glow Glass Skin Facial", 1, 2799, 2799);
    insPay.run("pay-2", "inv-2", 2000, "Card", "CARD-4491", nowISO);
    insComm.run("com-2", "sty-4", "inv-2", 2799, 15, 420, nowISO);

    // 13. Expenses
    const insExp = db.prepare(
      "INSERT INTO expenses (id, category, title, amount, expense_date, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    insExp.run("exp-1", "Rent", "Indiranagar Flagship Studio Lease", 95000, yesterday, "Monthly studio rent", nowISO);
    insExp.run("exp-2", "Electricity", "BESCOM Commercial Power & HVAC", 14800, yesterday, "Monthly utility bill", nowISO);
    insExp.run("exp-3", "Product Purchases", "L'Oréal & Olaplex Backbar Restock", 28500, today, "Invoice #SUP-441", nowISO);
    insExp.run("exp-4", "Maintenance", "Steamer & Hydra-Facial Calibration", 4200, today, "Quarterly servicing", nowISO);

    // 14. WhatsApp Automation Templates
    const templates = [
      [
        "wt-1",
        "booking_confirmation",
        "Booking Confirmation",
        "Hi {{customer_name}}, your Veloura Atelier appointment ({{booking_code}}) for {{services}} with {{stylist_name}} is booked for {{date}} at {{time}}. Location: {{address}}",
        null,
        1,
      ],
      [
        "wt-2",
        "reminder_24h",
        "24-Hour Appointment Reminder",
        "Reminder from Veloura Atelier: We look forward to welcoming you tomorrow ({{date}}) at {{time}} with {{stylist_name}}. Ref: {{booking_code}}.",
        24,
        1,
      ],
      [
        "wt-3",
        "reminder_2h",
        "2-Hour Appointment Reminder",
        "Your chair at Veloura Atelier is ready in 2 hours ({{time}}) with {{stylist_name}}. Need directions? Call {{phone}}.",
        2,
        1,
      ],
      [
        "wt-4",
        "special_occasion",
        "Birthday & Festive Offer",
        "Happy celebration from Veloura Atelier, {{customer_name}}! Enjoy your special privilege code {{promo_code}} for {{discount}} on your next ritual.",
        null,
        1,
      ],
      [
        "wt-5",
        "rebooking_followup",
        "Post-Visit Thank You & Rebooking",
        "Thank you for visiting Veloura Atelier, {{customer_name}}! Share your review here: {{review_link}} and reserve your next maintenance visit anytime.",
        null,
        1,
      ],
    ] as const;

    const insWt = db.prepare(
      "INSERT INTO whatsapp_templates (id, event_key, name, template_body, trigger_hours_before, is_enabled) VALUES (?, ?, ?, ?, ?, ?)"
    );
    for (const wt of templates) insWt.run(...wt);

    db.prepare(
      "INSERT INTO automation_logs (id, event_key, recipient_phone, message_preview, delivery_status, provider_message_id, error_detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    ).run(
      "alog-1",
      "booking_confirmation",
      "9876543210",
      "Hi Ishita Rao, your Veloura Atelier appointment (VLR-1041)...",
      "not_configured",
      null,
      "WhatsApp Business API credentials not configured in .env.local",
      yesterday
    );

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_FILE);
  initSchema(db);
  seedDatabase(db);
  dbInstance = db;
  return db;
}
