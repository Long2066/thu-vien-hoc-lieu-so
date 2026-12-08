import fs from "fs/promises";
import path from "path";
import { doc, getDoc, setDoc } from "firebase/firestore";
import type {
  CoverTheme,
  LibraryDatabase,
  OrderRecord,
  ResourceItem,
  ResourceRequestRecord,
  SiteConfig,
  ThptSubject,
  UserOccupation,
  UserRecord,
  VoucherRecord,
  WalletTransaction,
} from "@/types/library";
import { SEED_DATABASE } from "./seed-data";
import { hashPassword, isAdminEmail } from "./auth";
import { getFirestoreDb, isFirebaseConfigured } from "./firebase";
import { slugifyVietnamese } from "./utils";

let firestoreUnavailableUntil = 0;

async function withTimeout<T>(promise: Promise<T>, ms = 2500): Promise<T> {
  return await Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("FIRESTORE_TIMEOUT")), ms)
    ),
  ]);
}

async function readFromFirestore(): Promise<LibraryDatabase | null> {
  if (!isFirebaseConfigured() || Date.now() < firestoreUnavailableUntil) {
    return null;
  }
  try {
    const firestore = getFirestoreDb();
    const snap = await withTimeout(
      getDoc(doc(firestore, "library_state", "main")),
      2500
    );
    if (!snap.exists()) return null;
    const data = snap.data() as LibraryDatabase;
    if (!data || !Array.isArray(data.resources)) return null;
    return data;
  } catch {
    // Back off 60s when Firestore API is disabled/unreachable so pages stay instant
    firestoreUnavailableUntil = Date.now() + 60_000;
    return null;
  }
}

async function writeToFirestore(db: LibraryDatabase): Promise<void> {
  if (!isFirebaseConfigured() || Date.now() < firestoreUnavailableUntil) {
    return;
  }
  try {
    const firestore = getFirestoreDb();
    const clean = JSON.parse(JSON.stringify(db));
    await withTimeout(
      setDoc(doc(firestore, "library_state", "main"), {
        ...clean,
        _syncedAt: new Date().toISOString(),
      }),
      3000
    );
  } catch {
    firestoreUnavailableUntil = Date.now() + 60_000;
  }
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "library-db.json");
export const PRIVATE_STORAGE_DIR = path.join(process.cwd(), "storage", "private");
export const PUBLIC_PREVIEW_DIR = path.join(process.cwd(), "public", "uploads", "previews");

let writeQueue: Promise<void> = Promise.resolve();

async function ensureDirectories() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(PRIVATE_STORAGE_DIR, { recursive: true });
  await fs.mkdir(PUBLIC_PREVIEW_DIR, { recursive: true });
}

function buildDefaultUsers(): UserRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: "usr-admin-1",
      name: "Quản trị viên",
      email: "admin@hoclieuso.vn",
      provider: "email",
      passwordHash: hashPassword(process.env.ADMIN_PASSCODE || "admin123"),
      role: "ADMIN",
      blocked: false,
      createdAt: "2026-11-01T08:00:00Z",
      lastLoginAt: now,
    },
    {
      id: "usr-google-demo-1",
      name: "Nguyễn Minh Anh",
      email: "minhanh.gv@gmail.com",
      provider: "google",
      role: "USER",
      blocked: false,
      createdAt: "2026-11-18T10:15:00Z",
      lastLoginAt: "2026-12-06T09:20:00Z",
    },
  ];
}

export async function readDatabase(): Promise<LibraryDatabase> {
  await ensureDirectories();
  // 1. Try Firebase Cloud Firestore first
  const cloudDb = await readFromFirestore();
  if (cloudDb) {
    if (!Array.isArray(cloudDb.users) || cloudDb.users.length === 0) {
      cloudDb.users = buildDefaultUsers();
    }
    if (!Array.isArray(cloudDb.walletTransactions)) {
      cloudDb.walletTransactions = [];
    }
    return cloudDb;
  }

  // 2. Fallback to local JSON mirror (and push to Firestore when enabled)
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as LibraryDatabase;
    if (!parsed || !Array.isArray(parsed.resources)) {
      throw new Error("Invalid DB structure");
    }
    if (!Array.isArray(parsed.users) || parsed.users.length === 0) {
      parsed.users = buildDefaultUsers();
      await writeDatabase(parsed);
    }
    if (!Array.isArray(parsed.vouchers)) {
      parsed.vouchers = structuredClone(SEED_DATABASE.vouchers);
    }
    if (!Array.isArray(parsed.requests)) {
      parsed.requests = structuredClone(SEED_DATABASE.requests);
    }
    if (!Array.isArray(parsed.walletTransactions)) {
      parsed.walletTransactions = [];
    }
    return parsed;
  } catch {
    const initial: LibraryDatabase = {
      ...structuredClone(SEED_DATABASE),
      users: buildDefaultUsers(),
    };
    await fs.writeFile(DB_PATH, JSON.stringify(initial, null, 2), "utf-8");
    await writeToFirestore(initial);
    return initial;
  }
}

export async function writeDatabase(db: LibraryDatabase): Promise<void> {
  await ensureDirectories();
  const payload = JSON.stringify(db, null, 2);
  writeQueue = writeQueue.then(async () => {
    await fs.writeFile(DB_PATH, payload, "utf-8");
    await writeToFirestore(db);
  });
  await writeQueue;
}

// ================= RESOURCES =================
export async function getAllResources(): Promise<ResourceItem[]> {
  const db = await readDatabase();
  return db.resources;
}

export async function getResourceBySlug(slug: string): Promise<ResourceItem | undefined> {
  const db = await readDatabase();
  return db.resources.find((r) => r.slug === slug || r.id === slug);
}

export async function upsertResource(item: ResourceItem): Promise<ResourceItem> {
  const db = await readDatabase();
  const idx = db.resources.findIndex((r) => r.id === item.id);
  if (idx >= 0) {
    db.resources[idx] = { ...item, updatedAt: new Date().toISOString() };
  } else {
    db.resources.unshift(item);
  }
  await writeDatabase(db);
  return item;
}

export async function deleteResourceById(id: string): Promise<boolean> {
  const db = await readDatabase();
  const before = db.resources.length;
  db.resources = db.resources.filter((r) => r.id !== id);
  if (db.resources.length === before) return false;
  await writeDatabase(db);
  return true;
}

// ================= ORDERS =================
export async function createOrder(order: OrderRecord): Promise<OrderRecord> {
  const db = await readDatabase();
  db.orders.unshift(order);
  await writeDatabase(db);
  return order;
}

export async function getOrderByCode(orderCode: number): Promise<OrderRecord | undefined> {
  const db = await readDatabase();
  return db.orders.find((o) => o.orderCode === orderCode);
}

export async function getPaidOrdersByEmail(email: string): Promise<OrderRecord[]> {
  const db = await readDatabase();
  const norm = email.trim().toLowerCase();
  return db.orders.filter(
    (o) => o.status === "PAID" && o.customerEmail.trim().toLowerCase() === norm
  );
}

export async function markOrderPaid(orderCode: number): Promise<OrderRecord | undefined> {
  const db = await readDatabase();
  const order = db.orders.find((o) => o.orderCode === orderCode);
  if (!order) return undefined;
  if (order.status !== "PAID") {
    order.status = "PAID";
    order.paidAt = new Date().toISOString();
    for (const item of order.items) {
      const res = db.resources.find((r) => r.id === item.resourceId);
      if (res) res.downloads += 1;
    }
    await writeDatabase(db);
  }
  return order;
}

export async function cancelOrder(orderCode: number): Promise<OrderRecord | undefined> {
  const db = await readDatabase();
  const order = db.orders.find((o) => o.orderCode === orderCode);
  if (!order) return undefined;
  order.status = "CANCELLED";
  await writeDatabase(db);
  return order;
}

// ================= USERS & AUTH =================
export async function findUserByEmail(email: string): Promise<UserRecord | undefined> {
  const db = await readDatabase();
  const norm = email.trim().toLowerCase();
  return db.users.find((u) => u.email.trim().toLowerCase() === norm);
}

export async function createEmailUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<UserRecord> {
  const db = await readDatabase();
  const norm = input.email.trim().toLowerCase();
  const now = new Date().toISOString();
  const user: UserRecord = {
    id: `usr-${Date.now()}`,
    name: input.name.trim(),
    email: norm,
    provider: "email",
    passwordHash: hashPassword(input.password),
    role: isAdminEmail(norm) ? "ADMIN" : "USER",
    blocked: false,
    createdAt: now,
    lastLoginAt: now,
  };
  db.users.unshift(user);
  await writeDatabase(db);
  return user;
}

export async function upsertGoogleUser(input: {
  name: string;
  email: string;
  avatar?: string;
}): Promise<UserRecord> {
  const db = await readDatabase();
  const norm = input.email.trim().toLowerCase();
  const now = new Date().toISOString();
  const existing = db.users.find((u) => u.email.trim().toLowerCase() === norm);

  if (existing) {
    existing.name = input.name.trim() || existing.name;
    if (input.avatar) existing.avatar = input.avatar;
    existing.provider = "google";
    existing.lastLoginAt = now;
    if (isAdminEmail(norm)) existing.role = "ADMIN";
    await writeDatabase(db);
    return existing;
  }

  const created: UserRecord = {
    id: `usr-g-${Date.now()}`,
    name: input.name.trim() || norm.split("@")[0],
    email: norm,
    avatar: input.avatar,
    provider: "google",
    role: isAdminEmail(norm) ? "ADMIN" : "USER",
    blocked: false,
    createdAt: now,
    lastLoginAt: now,
  };
  db.users.unshift(created);
  await writeDatabase(db);
  return created;
}

export async function touchUserLastLogin(userId: string): Promise<void> {
  const db = await readDatabase();
  const u = db.users.find((x) => x.id === userId);
  if (u) {
    u.lastLoginAt = new Date().toISOString();
    await writeDatabase(db);
  }
}

export async function updateUserAdmin(
  userId: string,
  patch: { role?: "USER" | "ADMIN"; blocked?: boolean }
): Promise<UserRecord | null> {
  const db = await readDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  if (patch.role) user.role = patch.role;
  if (typeof patch.blocked === "boolean") user.blocked = patch.blocked;
  await writeDatabase(db);
  return user;
}

// ================= VOUCHERS =================
export async function upsertVoucher(voucher: VoucherRecord): Promise<VoucherRecord> {
  const db = await readDatabase();
  const code = voucher.code.trim().toUpperCase();
  const idx = db.vouchers.findIndex((v) => v.code.toUpperCase() === code);
  const record: VoucherRecord = { ...voucher, code };
  if (idx >= 0) {
    db.vouchers[idx] = record;
  } else {
    db.vouchers.unshift(record);
  }
  await writeDatabase(db);
  return record;
}

export async function deleteVoucher(code: string): Promise<boolean> {
  const db = await readDatabase();
  const before = db.vouchers.length;
  db.vouchers = db.vouchers.filter(
    (v) => v.code.toUpperCase() !== code.trim().toUpperCase()
  );
  if (db.vouchers.length === before) return false;
  await writeDatabase(db);
  return true;
}

// ================= SUBJECTS (THPT KNTT) =================
export async function addThptSubject(input: {
  name: string;
  description?: string;
  color?: CoverTheme;
}): Promise<ThptSubject> {
  const db = await readDatabase();
  const slug = slugifyVietnamese(input.name);
  const created: ThptSubject = {
    id: `sub-${slug}-${String(Date.now()).slice(-3)}`,
    name: input.name.trim(),
    slug,
    icon: "BookOpen",
    color: input.color || "blue",
    description:
      input.description?.trim() || "Học liệu chuẩn bộ sách Kết nối tri thức",
    grades: [10, 11, 12],
    chapters: [],
  };
  db.subjects.push(created);
  await writeDatabase(db);
  return created;
}

export async function addThptLesson(input: {
  subjectId: string;
  grade: 10 | 11 | 12;
  semester: "HK1" | "HK2" | "Chuyên đề";
  chapterName: string;
  lessonCode: string;
  lessonName: string;
}): Promise<ThptSubject | null> {
  const db = await readDatabase();
  const subject = db.subjects.find((s) => s.id === input.subjectId);
  if (!subject) return null;

  let chapter = subject.chapters.find(
    (c) =>
      c.grade === input.grade &&
      c.name.trim().toLowerCase() === input.chapterName.trim().toLowerCase()
  );

  if (!chapter) {
    chapter = {
      id: `ch-${Date.now()}`,
      grade: input.grade,
      semester: input.semester,
      name: input.chapterName.trim(),
      lessons: [],
    };
    subject.chapters.push(chapter);
  }

  chapter.lessons.push({
    id: `les-${Date.now()}`,
    code: input.lessonCode.trim() || undefined,
    name: input.lessonName.trim(),
  });

  if (!subject.grades.includes(input.grade)) {
    subject.grades.push(input.grade);
    subject.grades.sort((a, b) => a - b);
  }

  await writeDatabase(db);
  return subject;
}

export async function deleteThptLesson(
  subjectId: string,
  chapterId: string,
  lessonId: string
): Promise<boolean> {
  const db = await readDatabase();
  const subject = db.subjects.find((s) => s.id === subjectId);
  if (!subject) return false;
  const chapter = subject.chapters.find((c) => c.id === chapterId);
  if (!chapter) return false;
  const before = chapter.lessons.length;
  chapter.lessons = chapter.lessons.filter((l) => l.id !== lessonId);
  if (chapter.lessons.length === before) return false;
  if (chapter.lessons.length === 0) {
    subject.chapters = subject.chapters.filter((c) => c.id !== chapterId);
  }
  await writeDatabase(db);
  return true;
}

// ================= REQUESTS & SITE CONFIG =================
export async function addResourceRequest(
  req: ResourceRequestRecord
): Promise<ResourceRequestRecord> {
  const db = await readDatabase();
  db.requests.unshift(req);
  await writeDatabase(db);
  return req;
}

export async function updateRequestStatus(
  id: string,
  status: ResourceRequestRecord["status"]
): Promise<ResourceRequestRecord | null> {
  const db = await readDatabase();
  const item = db.requests.find((r) => r.id === id);
  if (!item) return null;
  item.status = status;
  await writeDatabase(db);
  return item;
}

export async function deleteRequest(id: string): Promise<boolean> {
  const db = await readDatabase();
  const before = db.requests.length;
  db.requests = db.requests.filter((r) => r.id !== id);
  if (db.requests.length === before) return false;
  await writeDatabase(db);
  return true;
}

export async function updateSiteConfig(
  patch: Partial<SiteConfig>
): Promise<SiteConfig> {
  const db = await readDatabase();
  db.siteConfig = { ...db.siteConfig, ...patch };
  await writeDatabase(db);
  return db.siteConfig;
}

// ================= USER PROFILE, SAVED & PASSWORD =================
export async function findUserById(userId: string): Promise<UserRecord | undefined> {
  const db = await readDatabase();
  return db.users.find((u) => u.id === userId);
}

export async function updateUserProfile(
  userId: string,
  patch: {
    name?: string;
    phone?: string;
    occupation?: UserOccupation;
    organization?: string;
    avatar?: string;
  }
): Promise<UserRecord | null> {
  const db = await readDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  if (typeof patch.name === "string" && patch.name.trim().length >= 2) {
    user.name = patch.name.trim();
  }
  if (typeof patch.phone === "string") {
    user.phone = patch.phone.trim();
  }
  if (patch.occupation) {
    user.occupation = patch.occupation;
  }
  if (typeof patch.organization === "string") {
    user.organization = patch.organization.trim();
  }
  if (typeof patch.avatar === "string") {
    user.avatar = patch.avatar.trim() || undefined;
  }
  await writeDatabase(db);
  return user;
}

export async function updateUserPassword(
  userId: string,
  newPassword: string
): Promise<UserRecord | null> {
  const db = await readDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  user.passwordHash = hashPassword(newPassword);
  await writeDatabase(db);
  return user;
}

export async function toggleUserSavedResource(
  userId: string,
  resourceId: string
): Promise<{ saved: boolean; savedResourceIds: string[] } | null> {
  const db = await readDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  const current = Array.isArray(user.savedResourceIds)
    ? [...user.savedResourceIds]
    : [];
  const exists = current.includes(resourceId);
  const next = exists
    ? current.filter((id) => id !== resourceId)
    : [resourceId, ...current];
  user.savedResourceIds = next;
  await writeDatabase(db);
  return { saved: !exists, savedResourceIds: next };
}

export async function getAllOrdersByEmail(email: string): Promise<OrderRecord[]> {
  const db = await readDatabase();
  const norm = email.trim().toLowerCase();
  return db.orders.filter(
    (o) => o.customerEmail.trim().toLowerCase() === norm
  );
}

// ================= WALLET & TRANSACTIONS =================
export async function getUserWalletTransactions(
  userId: string,
  email?: string
): Promise<WalletTransaction[]> {
  const db = await readDatabase();
  const norm = (email || "").trim().toLowerCase();
  const list = Array.isArray(db.walletTransactions) ? db.walletTransactions : [];
  return list.filter(
    (tx) =>
      tx.userId === userId ||
      (norm && tx.userEmail.trim().toLowerCase() === norm)
  );
}

export async function createWalletTopupTx(
  tx: WalletTransaction
): Promise<WalletTransaction> {
  const db = await readDatabase();
  if (!Array.isArray(db.walletTransactions)) {
    db.walletTransactions = [];
  }
  db.walletTransactions.unshift(tx);
  await writeDatabase(db);
  return tx;
}

export async function getWalletTxByOrderCode(
  orderCode: number
): Promise<WalletTransaction | undefined> {
  const db = await readDatabase();
  const list = Array.isArray(db.walletTransactions) ? db.walletTransactions : [];
  return list.find((tx) => tx.orderCode === orderCode);
}

export async function completeWalletTopup(
  orderCode: number
): Promise<{ tx: WalletTransaction; balance: number } | null> {
  const db = await readDatabase();
  if (!Array.isArray(db.walletTransactions)) {
    db.walletTransactions = [];
  }
  const tx = db.walletTransactions.find((t) => t.orderCode === orderCode);
  if (!tx) return null;

  const user =
    db.users.find((u) => u.id === tx.userId) ||
    db.users.find(
      (u) => u.email.trim().toLowerCase() === tx.userEmail.trim().toLowerCase()
    );
  if (!user) return null;

  if (tx.status === "COMPLETED") {
    return { tx, balance: user.walletBalance || 0 };
  }

  const nextBalance = (user.walletBalance || 0) + Math.max(0, tx.amount);
  user.walletBalance = nextBalance;
  tx.status = "COMPLETED";
  tx.balanceAfter = nextBalance;
  tx.completedAt = new Date().toISOString();

  await writeDatabase(db);
  return { tx, balance: nextBalance };
}

export async function payOrderWithWallet(input: {
  userId: string;
  order: OrderRecord;
}): Promise<
  | { ok: true; order: OrderRecord; balance: number; tx: WalletTransaction }
  | { ok: false; error: string; balance: number }
> {
  const db = await readDatabase();
  const user = db.users.find((u) => u.id === input.userId);
  if (!user) {
    return { ok: false, error: "Không tìm thấy tài khoản.", balance: 0 };
  }
  const currentBalance = user.walletBalance || 0;
  if (currentBalance < input.order.totalAmount) {
    return {
      ok: false,
      error: "Số dư ví chưa đủ để thanh toán đơn hàng này.",
      balance: currentBalance,
    };
  }

  const nextBalance = currentBalance - input.order.totalAmount;
  user.walletBalance = nextBalance;

  const now = new Date().toISOString();
  const paidOrder: OrderRecord = {
    ...input.order,
    items: input.order.items.map((item) => ({
      ...item,
      maxDownloads: item.maxDownloads ?? 1,
      downloadsUsed: item.downloadsUsed ?? 0,
    })),
    status: "PAID",
    paymentMode: input.order.totalAmount === 0 ? "FREE" : "WALLET",
    paidAt: now,
  };
  db.orders.unshift(paidOrder);

  for (const item of paidOrder.items) {
    const res = db.resources.find((r) => r.id === item.resourceId);
    if (res) res.downloads += 1;
  }

  const tx: WalletTransaction = {
    id: `wtx-buy-${Date.now()}`,
    orderCode: paidOrder.orderCode,
    userId: user.id,
    userEmail: user.email,
    type: "PURCHASE",
    amount: -paidOrder.totalAmount,
    balanceAfter: nextBalance,
    status: "COMPLETED",
    paymentMode: "WALLET",
    description: `Thanh toán đơn #${paidOrder.orderCode} (${paidOrder.items.length} học liệu)`,
    createdAt: now,
    completedAt: now,
  };
  if (!Array.isArray(db.walletTransactions)) {
    db.walletTransactions = [];
  }
  db.walletTransactions.unshift(tx);

  await writeDatabase(db);
  return { ok: true, order: paidOrder, balance: nextBalance, tx };
}

export async function purchaseSingleDownloadWithWallet(input: {
  userId: string;
  resourceId: string;
}): Promise<
  | {
      ok: true;
      orderCode: number;
      balance: number;
      price: number;
      order: OrderRecord;
      tx?: WalletTransaction;
    }
  | {
      ok: false;
      error: string;
      insufficient?: boolean;
      balance: number;
      required?: number;
      shortfall?: number;
    }
> {
  const db = await readDatabase();
  const user = db.users.find((u) => u.id === input.userId);
  if (!user) {
    return { ok: false, error: "Không tìm thấy tài khoản.", balance: 0 };
  }

  const resource = db.resources.find(
    (r) => r.id === input.resourceId || r.slug === input.resourceId
  );
  if (!resource) {
    return {
      ok: false,
      error: "Không tìm thấy học liệu.",
      balance: user.walletBalance || 0,
    };
  }

  const currentBalance = user.walletBalance || 0;
  const price = Math.max(0, Math.round(resource.price || 0));

  if (price > 0 && currentBalance < price) {
    return {
      ok: false,
      error: "Số dư ví chưa đủ cho lượt tải này.",
      insufficient: true,
      balance: currentBalance,
      required: price,
      shortfall: price - currentBalance,
    };
  }

  const nextBalance = currentBalance - price;
  user.walletBalance = nextBalance;

  const orderCode = Number(
    `${Date.now().toString().slice(-8)}${Math.floor(10 + Math.random() * 89)}`
  );
  const now = new Date().toISOString();

  const order: OrderRecord = {
    orderCode,
    customerName: user.name,
    customerEmail: user.email,
    customerPhone: user.phone,
    items: [
      {
        resourceId: resource.id,
        slug: resource.slug,
        title: resource.title,
        price,
        level: resource.level,
        kind: resource.kind,
        formats: resource.formats,
        maxDownloads: 1,
        downloadsUsed: 0,
      },
    ],
    subtotal: price,
    discountAmount: 0,
    totalAmount: price,
    status: "PAID",
    paymentMode: price === 0 ? "FREE" : "WALLET",
    createdAt: now,
    paidAt: now,
  };

  db.orders.unshift(order);
  resource.downloads += 1;

  let tx: WalletTransaction | undefined;
  if (price > 0) {
    tx = {
      id: `wtx-dl-${Date.now()}`,
      orderCode,
      userId: user.id,
      userEmail: user.email,
      type: "PURCHASE",
      amount: -price,
      balanceAfter: nextBalance,
      status: "COMPLETED",
      paymentMode: "WALLET",
      description: `Tải: ${resource.title.slice(0, 60)}`,
      createdAt: now,
      completedAt: now,
    };
    if (!Array.isArray(db.walletTransactions)) {
      db.walletTransactions = [];
    }
    db.walletTransactions.unshift(tx);
  }

  await writeDatabase(db);
  return { ok: true, orderCode, balance: nextBalance, price, order, tx };
}

export async function consumeDownloadPass(input: {
  userEmail: string;
  resourceId: string;
  orderCode?: number;
}): Promise<{ ok: true; orderCode: number } | { ok: false; reason: string }> {
  const db = await readDatabase();
  const normEmail = input.userEmail.trim().toLowerCase();

  const candidates = db.orders.filter(
    (o) =>
      o.status === "PAID" &&
      o.customerEmail.trim().toLowerCase() === normEmail &&
      (!input.orderCode || o.orderCode === input.orderCode)
  );

  for (const order of candidates) {
    const item = order.items.find((i) => i.resourceId === input.resourceId);
    if (!item) continue;
    const max = item.maxDownloads ?? 1;
    const used = item.downloadsUsed ?? 0;
    if (used < max) {
      item.maxDownloads = max;
      item.downloadsUsed = used + 1;
      item.lastDownloadedAt = new Date().toISOString();
      await writeDatabase(db);
      return { ok: true, orderCode: order.orderCode };
    }
  }

  return {
    ok: false,
    reason:
      "Lượt tải này đã được sử dụng hoặc chưa thanh toán. Vui lòng thanh toán lượt tải mới.",
  };
}
