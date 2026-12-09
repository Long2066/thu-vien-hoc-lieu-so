export type LevelKey = "thpt" | "dai-hoc" | "khac";

export type ResourceKind =
  | "slide"
  | "giao-an"
  | "phieu-bai-tap"
  | "de-kiem-tra"
  | "combo";

export type ResourceFormat = "PPTX" | "DOCX" | "PDF" | "CANVA" | "ZIP";

export type CoverTheme =
  | "navy"
  | "blue"
  | "indigo"
  | "emerald"
  | "amber"
  | "rose"
  | "slate";

export interface SlidePreviewFrame {
  id: string;
  imageUrl?: string;
  title: string;
  subtitle?: string;
  tag?: string;
  layout:
    | "cover"
    | "diagram"
    | "bullets"
    | "comparison"
    | "chart"
    | "timeline"
    | "formula"
    | "lesson-plan";
  theme: CoverTheme;
  points?: string[];
  highlight?: string;
  metrics?: { label: string; value: string }[];
}

export interface ThptLesson {
  id: string;
  name: string;
  code?: string;
}

export interface ThptChapter {
  id: string;
  grade: 10 | 11 | 12;
  semester: "HK1" | "HK2" | "Chuyên đề";
  name: string;
  lessons: ThptLesson[];
}

export interface ThptSubject {
  id: string;
  name: string;
  slug: string;
  icon: string;
  color: CoverTheme;
  description: string;
  grades: (10 | 11 | 12)[];
  chapters: ThptChapter[];
}

export interface ResourceItem {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  level: LevelKey;
  kind: ResourceKind;
  formats: ResourceFormat[];
  // THPT-only fields (always Kết nối tri thức)
  textbook?: "Kết nối tri thức";
  grade?: 10 | 11 | 12;
  semester?: "HK1" | "HK2" | "Chuyên đề";
  subjectId?: string;
  subjectName?: string;
  chapterId?: string;
  chapterName?: string;
  lessonId?: string;
  lessonName?: string;
  // University & general tags
  styleTag?: string;
  tags: string[];
  // Pricing & specs
  price: number;
  originalPrice?: number;
  slideCount?: number;
  pageCount?: number;
  aspectRatio?: string;
  fileSize: string;
  software: string[];
  editable: boolean;
  fontIncluded: boolean;
  downloads: number;
  rating: number;
  reviewCount: number;
  featured?: boolean;
  isNew?: boolean;
  isCombo?: boolean;
  comboIncludes?: string[];
  coverImage?: string;
  coverTheme: CoverTheme;
  previewSlides: SlidePreviewFrame[];
  highlights: string[];
  filePath?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  resourceId: string;
  slug: string;
  title: string;
  price: number;
  level: LevelKey;
  kind: ResourceKind;
  formats: ResourceFormat[];
  maxDownloads?: number;
  downloadsUsed?: number;
  lastDownloadedAt?: string;
}

export interface OrderRecord {
  orderCode: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  items: OrderItem[];
  subtotal: number;
  discountCode?: string;
  discountAmount: number;
  totalAmount: number;
  status: "PENDING" | "PAID" | "CANCELLED";
  paymentMode: "PAYOS_LIVE" | "PAYOS_DEMO" | "WALLET" | "FREE";
  payosCheckoutUrl?: string;
  payosQrCode?: string;
  payosAccountNumber?: string;
  payosAccountName?: string;
  payosBin?: string;
  payosDescription?: string;
  createdAt: string;
  paidAt?: string;
}

export interface VoucherRecord {
  code: string;
  percent?: number;
  amount?: number;
  minOrder?: number;
  active: boolean;
  description: string;
}

export interface ResourceRequestRecord {
  id: string;
  level: LevelKey;
  title: string;
  details: string;
  contact: string;
  createdAt: string;
  status: "NEW" | "IN_PROGRESS" | "DONE";
}

export interface SiteConfig {
  brandName: string;
  tagline: string;
  supportEmail: string;
  supportZalo: string;
  hotline: string;
}

export type UserOccupation = "teacher" | "student" | "other";

export type WalletTxType = "TOPUP" | "PURCHASE" | "ADMIN_ADJUST" | "REFUND";
export type WalletTxStatus = "PENDING" | "COMPLETED" | "CANCELLED";

export interface WalletTransaction {
  id: string;
  orderCode?: number;
  userId: string;
  userEmail: string;
  type: WalletTxType;
  amount: number; // positive credit, negative debit
  balanceAfter?: number;
  status: WalletTxStatus;
  paymentMode?: "PAYOS_LIVE" | "PAYOS_DEMO" | "WALLET" | "MANUAL";
  description: string;
  payosCheckoutUrl?: string;
  payosQrCode?: string;
  payosAccountNumber?: string;
  payosAccountName?: string;
  payosBin?: string;
  createdAt: string;
  completedAt?: string;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  phone?: string;
  occupation?: UserOccupation;
  organization?: string;
  walletBalance?: number;
  savedResourceIds?: string[];
  provider: "email" | "google";
  passwordHash?: string;
  role: "USER" | "ADMIN";
  blocked?: boolean;
  createdAt: string;
  lastLoginAt: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  phone?: string;
  occupation?: UserOccupation;
  organization?: string;
  walletBalance?: number;
  hasPassword?: boolean;
  savedResourceIds?: string[];
  provider: "email" | "google";
  role: "USER" | "ADMIN";
}

export interface LibraryDatabase {
  siteConfig: SiteConfig;
  users: UserRecord[];
  subjects: ThptSubject[];
  resources: ResourceItem[];
  orders: OrderRecord[];
  vouchers: VoucherRecord[];
  requests: ResourceRequestRecord[];
  walletTransactions?: WalletTransaction[];
}
