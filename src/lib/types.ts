export type UserRole =
  | "customer"
  | "reception_staff"
  | "stylist_staff"
  | "owner_admin";

export type AppointmentStatus =
  | "Pending"
  | "Confirmed"
  | "Completed"
  | "Cancelled"
  | "Rescheduled";

export type MembershipTier = "Silver" | "Gold" | "Platinum";

export type ReviewStatus = "Pending" | "Approved" | "Rejected";

export type PaymentMethod = "Cash" | "UPI" | "Card" | "Online" | "Split";

export type InvoicePaymentStatus = "Paid" | "Partial" | "Pending" | "Refunded";

export type ExpenseCategory =
  | "Rent"
  | "Electricity"
  | "Salaries"
  | "Product Purchases"
  | "Equipment"
  | "Maintenance"
  | "Other";

export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Service {
  id: string;
  categoryId: string;
  categoryName?: string;
  name: string;
  description: string;
  imageUrl: string;
  price: number;
  discountedPrice: number | null;
  durationMins: number;
  packageTag: string | null;
  isFeatured: boolean;
  isActive: boolean;
}

export interface StaffMember {
  id: string;
  name: string;
  designation: string;
  experienceYears: number;
  specialization: string;
  bio: string;
  skills: string[];
  achievements: string[];
  certifications: string[];
  training: string;
  photoUrl: string;
  rating: number;
  commissionPercent: number;
  weeklyHoliday: string;
  workStart: string;
  workEnd: string;
  isActive: boolean;
  isFeatured: boolean;
}

export interface Appointment {
  id: string;
  bookingCode: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  staffId: string;
  staffName?: string;
  serviceIds: string[];
  serviceNames?: string[];
  date: string;
  timeSlot: string;
  durationMins: number;
  totalAmount: number;
  advancePaid: number;
  paymentMode: string;
  razorpayPaymentId: string | null;
  status: AppointmentStatus;
  specialRequests: string | null;
  offerCode: string | null;
  createdAt: string;
}

export interface CustomerProfile {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  email: string;
  birthday: string | null;
  loyaltyPoints: number;
  favouriteStaffId: string | null;
  whatsappOptIn: boolean;
  emailOptIn: boolean;
  notes: string | null;
  createdAt: string;
}

export interface MembershipPlan {
  id: string;
  name: string;
  tier: MembershipTier;
  price: number;
  discountPercent: number;
  durationDays: number;
  pointsMultiplier: number;
  benefits: string[];
  isActive: boolean;
}

export interface CustomerMembership {
  id: string;
  customerId: string;
  customerName?: string;
  planId: string;
  planName?: string;
  tier?: MembershipTier;
  discountPercent?: number;
  startDate: string;
  expiryDate: string;
  status: "Active" | "Expired" | "Cancelled";
  amountPaid: number;
  paymentMethod: string;
  createdAt: string;
}

export interface LoyaltyTransaction {
  id: string;
  customerId: string;
  customerName?: string;
  points: number;
  transactionType: "earn" | "redeem" | "birthday" | "referral" | "adjustment";
  description: string;
  referenceId: string | null;
  createdAt: string;
}

export interface Offer {
  id: string;
  title: string;
  category: string;
  description: string;
  discountLabel: string;
  discountPercent: number;
  promoCode: string;
  validFrom: string;
  validUntil: string;
  terms: string;
  isActive: boolean;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  beforeImageUrl: string | null;
  caption: string;
  isFeatured: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  customerName: string;
  customerEmail: string | null;
  bookingCode: string | null;
  serviceName: string;
  rating: number;
  comment: string;
  isVerified: boolean;
  status: ReviewStatus;
  isFeatured: boolean;
  createdAt: string;
}

export interface InventoryProduct {
  id: string;
  sku: string;
  name: string;
  brand: string;
  purchasePrice: number;
  sellingPrice: number;
  stockQty: number;
  lowStockThreshold: number;
  supplierName: string;
  supplierPhone: string;
  isActive: boolean;
}

export interface StockTransaction {
  id: string;
  productId: string;
  productName?: string;
  changeQty: number;
  reason: string;
  referenceId: string | null;
  createdAt: string;
}

export interface InvoiceItem {
  id?: string;
  itemType: "service" | "product" | "membership";
  referenceId?: string | null;
  staffId?: string | null;
  staffName?: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface PaymentEntry {
  id?: string;
  amount: number;
  method: "Cash" | "UPI" | "Card" | "Online";
  reference?: string;
  createdAt?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  appointmentId: string | null;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  staffId: string | null;
  staffName?: string;
  subtotal: number;
  discountAmount: number;
  loyaltyRedeemedAmount: number;
  taxPercent: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  paymentStatus: InvoicePaymentStatus;
  paymentMethod: PaymentMethod;
  items: InvoiceItem[];
  payments: PaymentEntry[];
  createdAt: string;
}

export interface Expense {
  id: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  expenseDate: string;
  notes: string | null;
  createdAt: string;
}

export interface StaffCommission {
  id: string;
  staffId: string;
  staffName?: string;
  invoiceId: string;
  invoiceNumber?: string;
  serviceAmount: number;
  commissionPercent: number;
  commissionAmount: number;
  createdAt: string;
}

export interface WhatsAppTemplate {
  id: string;
  eventKey: string;
  name: string;
  templateBody: string;
  triggerHoursBefore: number | null;
  isEnabled: boolean;
}

export interface AutomationLog {
  id: string;
  eventKey: string;
  recipientPhone: string;
  messagePreview: string;
  deliveryStatus: "sent" | "failed" | "not_configured" | "opted_out";
  providerMessageId: string | null;
  errorDetail: string | null;
  createdAt: string;
}

export interface Enquiry {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string | null;
  details: string | null;
  createdAt: string;
}

export type BusinessSettings = Record<string, string>;
