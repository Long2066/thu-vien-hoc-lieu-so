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

const SHARED_ROOT = path.resolve(
  process.cwd(),
  process.env.SHARED_ROOT_DIR || ".."
);
const DATA_DIR = path.join(SHARED_ROOT, "data");
const DB_PATH = path.join(DATA_DIR, "library-db.json");
export const PRIVATE_STORAGE_DIR = path.join(SHARED_ROOT, "storage", "private");
export const PUBLIC_PREVIEW_DIR = path.join(
  SHARED_ROOT,
  "public",
  "uploads",
  "previews"
);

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
  const cloudDb = await readFromFirestore();
  if (cloudDb) {
    if (!Array.isArray(cloudDb.users) || cloudDb.users.length === 0) {
      cloudDb.users = buildDefaultUsers();
    }
    return cloudDb;
  }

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
  patch: {
    role?: "USER" | "ADMIN";
    blocked?: boolean;
    walletDelta?: number;
    walletNote?: string;
  }
): Promise<UserRecord | null> {
  const db = await readDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  if (patch.role) user.role = patch.role;
  if (typeof patch.blocked === "boolean") user.blocked = patch.blocked;
  if (typeof patch.walletDelta === "number" && Number.isFinite(patch.walletDelta) && patch.walletDelta !== 0) {
    const current = user.walletBalance || 0;
    const nextBalance = Math.max(0, Math.round(current + patch.walletDelta));
    const appliedDelta = nextBalance - current;
    user.walletBalance = nextBalance;
    if (!Array.isArray(db.walletTransactions)) {
      db.walletTransactions = [];
    }
    const now = new Date().toISOString();
    const tx: WalletTransaction = {
      id: `wtx-adm-${Date.now()}`,
      userId: user.id,
      userEmail: user.email,
      type: "ADMIN_ADJUST",
      amount: appliedDelta,
      balanceAfter: nextBalance,
      status: "COMPLETED",
      paymentMode: "MANUAL",
      description:
        patch.walletNote?.trim() ||
        (appliedDelta > 0
          ? "Quản trị viên cộng số dư vào ví"
          : "Quản trị viên điều chỉnh giảm số dư ví"),
      createdAt: now,
      completedAt: now,
    };
    db.walletTransactions.unshift(tx);
  }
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
