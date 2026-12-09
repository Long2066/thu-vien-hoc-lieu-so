export type AdminSection =
  | "overview"
  | "resources"
  | "orders"
  | "users"
  | "requests"
  | "settings";

export const SECTION_TO_PATH: Record<AdminSection, string> = {
  overview: "/tong-quan",
  resources: "/hoc-lieu",
  orders: "/don-hang",
  users: "/nguoi-dung",
  requests: "/yeu-cau",
  settings: "/cai-dat",
};

export const SLUG_TO_SECTION: Record<string, AdminSection> = {
  "tong-quan": "overview",
  "hoc-lieu": "resources",
  "don-hang": "orders",
  "nguoi-dung": "users",
  "yeu-cau": "requests",
  "cai-dat": "settings",
};
