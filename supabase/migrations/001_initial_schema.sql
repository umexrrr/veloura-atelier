-- VELOURA ATELIER: Production PostgreSQL / Supabase Schema + RLS Policies

create extension if not exists "pgcrypto";

-- 1. Users & Auth Mapping
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  role text not null check (role in ('customer', 'reception_staff', 'stylist_staff', 'owner_admin')),
  full_name text not null,
  phone text,
  password_hash text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Customer Profiles
create table if not exists customer_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references users(id) on delete cascade,
  full_name text not null,
  phone text unique not null,
  email text,
  birthday date,
  loyalty_points integer not null default 0,
  favourite_staff_id uuid,
  whatsapp_opt_in boolean not null default true,
  email_opt_in boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

-- 3. Admin Accounts
create table if not exists admin_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references users(id) on delete cascade,
  display_name text not null,
  email text unique not null,
  role text not null check (role in ('owner_admin', 'reception_staff', 'stylist_staff')),
  permissions jsonb not null default '[]'::jsonb,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

-- 4. Staff
create table if not exists staff (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  designation text not null,
  experience_years integer not null default 1,
  specialization text not null,
  bio text not null,
  skills jsonb not null default '[]'::jsonb,
  achievements jsonb not null default '[]'::jsonb,
  certifications jsonb not null default '[]'::jsonb,
  training text not null default '',
  photo_url text not null,
  rating numeric(3,2) not null default 4.9,
  commission_percent numeric(5,2) not null default 15.00,
  weekly_holiday text not null default 'Monday',
  work_start text not null default '10:00',
  work_end text not null default '20:00',
  is_active boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

-- 5. Staff Schedules
create table if not exists staff_schedules (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references staff(id) on delete cascade,
  day_of_week text not null,
  start_time text not null,
  end_time text not null,
  is_off boolean not null default false
);

-- 6. Service Categories
create table if not exists service_categories (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  slug text unique not null,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

-- 7. Services
create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references service_categories(id) on delete restrict,
  name text not null,
  description text not null,
  image_url text not null,
  price numeric(10,2) not null check (price >= 0),
  discounted_price numeric(10,2),
  duration_mins integer not null check (duration_mins >= 10),
  package_tag text,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 8. Appointments
create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  booking_code text unique not null,
  customer_id uuid references customer_profiles(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  staff_id uuid not null references staff(id) on delete restrict,
  service_ids jsonb not null default '[]'::jsonb,
  appointment_date date not null,
  time_slot text not null,
  duration_mins integer not null,
  total_amount numeric(10,2) not null,
  advance_paid numeric(10,2) not null default 0,
  payment_mode text not null default 'Pay at Salon',
  razorpay_payment_id text,
  status text not null check (status in ('Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rescheduled')),
  special_requests text,
  offer_code text,
  created_at timestamptz not null default now()
);

-- 9. Membership Plans
create table if not exists membership_plans (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  tier text not null check (tier in ('Silver', 'Gold', 'Platinum')),
  price numeric(10,2) not null,
  discount_percent numeric(5,2) not null,
  duration_days integer not null,
  points_multiplier numeric(4,2) not null default 1.0,
  benefits jsonb not null default '[]'::jsonb,
  is_active boolean not null default true
);

-- 10. Customer Memberships
create table if not exists customer_memberships (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customer_profiles(id) on delete cascade,
  plan_id uuid not null references membership_plans(id) on delete restrict,
  start_date date not null,
  expiry_date date not null,
  status text not null check (status in ('Active', 'Expired', 'Cancelled')),
  amount_paid numeric(10,2) not null,
  payment_method text not null,
  created_at timestamptz not null default now()
);

-- 11. Loyalty Transactions
create table if not exists loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customer_profiles(id) on delete cascade,
  points integer not null,
  transaction_type text not null check (transaction_type in ('earn', 'redeem', 'birthday', 'referral', 'adjustment')),
  description text not null,
  reference_id text,
  created_at timestamptz not null default now()
);

-- 12. Offers
create table if not exists offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  description text not null,
  discount_label text not null,
  discount_percent numeric(5,2) not null default 0,
  promo_code text unique not null,
  valid_from date not null,
  valid_until date not null,
  terms text not null,
  is_active boolean not null default true
);

-- 13. Gallery
create table if not exists gallery (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  image_url text not null,
  before_image_url text,
  caption text,
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

-- 14. Reviews
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_email text,
  booking_code text,
  service_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  is_verified boolean not null default false,
  status text not null check (status in ('Pending', 'Approved', 'Rejected')),
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

-- 15. Inventory Products
create table if not exists inventory_products (
  id uuid primary key default gen_random_uuid(),
  sku text unique not null,
  name text not null,
  brand text not null,
  purchase_price numeric(10,2) not null,
  selling_price numeric(10,2) not null,
  stock_qty integer not null default 0,
  low_stock_threshold integer not null default 5,
  supplier_name text not null,
  supplier_phone text,
  is_active boolean not null default true
);

-- 16. Stock Transactions
create table if not exists stock_transactions (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references inventory_products(id) on delete cascade,
  change_qty integer not null,
  reason text not null,
  reference_id text,
  created_at timestamptz not null default now()
);

-- 17. Invoices
create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text unique not null,
  appointment_id uuid references appointments(id) on delete set null,
  customer_id uuid references customer_profiles(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  staff_id uuid references staff(id) on delete set null,
  subtotal numeric(10,2) not null,
  discount_amount numeric(10,2) not null default 0,
  loyalty_redeemed_amount numeric(10,2) not null default 0,
  tax_percent numeric(5,2) not null default 18.00,
  tax_amount numeric(10,2) not null default 0,
  total_amount numeric(10,2) not null,
  paid_amount numeric(10,2) not null default 0,
  balance_due numeric(10,2) not null default 0,
  payment_status text not null check (payment_status in ('Paid', 'Partial', 'Pending', 'Refunded')),
  payment_method text not null,
  created_at timestamptz not null default now()
);

-- 18. Invoice Items
create table if not exists invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  item_type text not null check (item_type in ('service', 'product', 'membership')),
  reference_id text,
  staff_id uuid references staff(id) on delete set null,
  name text not null,
  quantity integer not null default 1,
  unit_price numeric(10,2) not null,
  total_price numeric(10,2) not null
);

-- 19. Payments
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  amount numeric(10,2) not null,
  method text not null check (method in ('Cash', 'UPI', 'Card', 'Online')),
  reference text,
  created_at timestamptz not null default now()
);

-- 20. Expenses
create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('Rent', 'Electricity', 'Salaries', 'Product Purchases', 'Equipment', 'Maintenance', 'Other')),
  title text not null,
  amount numeric(10,2) not null,
  expense_date date not null,
  notes text,
  created_at timestamptz not null default now()
);

-- 21. Staff Commissions
create table if not exists staff_commissions (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references staff(id) on delete cascade,
  invoice_id uuid not null references invoices(id) on delete cascade,
  service_amount numeric(10,2) not null,
  commission_percent numeric(5,2) not null,
  commission_amount numeric(10,2) not null,
  created_at timestamptz not null default now()
);

-- 22. WhatsApp Templates
create table if not exists whatsapp_templates (
  id uuid primary key default gen_random_uuid(),
  event_key text unique not null,
  name text not null,
  template_body text not null,
  trigger_hours_before integer,
  is_enabled boolean not null default true
);

-- 23. Automation Logs
create table if not exists automation_logs (
  id uuid primary key default gen_random_uuid(),
  event_key text not null,
  recipient_phone text not null,
  message_preview text not null,
  delivery_status text not null check (delivery_status in ('sent', 'failed', 'not_configured', 'opted_out')),
  provider_message_id text,
  error_detail text,
  created_at timestamptz not null default now()
);

-- 24. Business Settings & Website Content
create table if not exists business_settings (
  key text primary key,
  value text not null
);

-- 25. Enquiries
create table if not exists enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  subject text not null,
  message text not null,
  status text not null default 'New',
  created_at timestamptz not null default now()
);

-- 26. Audit Logs
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_email text not null,
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details text,
  created_at timestamptz not null default now()
);

-- Row Level Security (Supabase)
alter table customer_profiles enable row level security;
alter table appointments enable row level security;
alter table invoices enable row level security;
alter table expenses enable row level security;
alter table audit_logs enable row level security;

create policy "Customers view own profile" on customer_profiles
  for select using (auth.uid() = user_id);

create policy "Customers update own profile" on customer_profiles
  for update using (auth.uid() = user_id);

create policy "Public read active services" on services
  for select using (is_active = true);
