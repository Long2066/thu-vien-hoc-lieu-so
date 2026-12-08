#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Thư viện Học Liệu Số — Script triển khai tự động trên Altare VPS (Ubuntu 24.04)
# Web chính : https://thuvienhoclieuso.pro.vn       (Port 28562)
# Cổng Admin: https://admin.thuvienhoclieuso.pro.vn (Port 25275)
# ==============================================================================

REPO_URL="https://github.com/Long2066/thu-vien-hoc-lieu-so.git"
APP_DIR="${APP_DIR:-$HOME/thu-vien-hoc-lieu-so}"
WEB_PORT="${WEB_PORT:-28562}"
ADMIN_PORT="${ADMIN_PORT:-25275}"
DOMAIN_WEB="${DOMAIN_WEB:-https://thuvienhoclieuso.pro.vn}"
DOMAIN_ADMIN="${DOMAIN_ADMIN:-https://admin.thuvienhoclieuso.pro.vn}"
PPTX_NAME="triet-hoc-mac-lenin-chuong-2-chu-nghia-duy-vat-bien-chung.pptx"
PPTX_URL="https://github.com/Long2066/thu-vien-hoc-lieu-so/releases/download/v1.0-assets/${PPTX_NAME}"

SUDO=""
if [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null 2>&1; then
  SUDO="sudo"
fi

echo "==> [1/7] Kiểm tra git, curl và Node.js 20+"
if ! command -v git >/dev/null 2>&1 || ! command -v curl >/dev/null 2>&1; then
  $SUDO apt-get update -y
  $SUDO apt-get install -y git curl ca-certificates openssl
fi

NEED_NODE=1
if command -v node >/dev/null 2>&1; then
  NODE_MAJOR="$(node -v | sed 's/^v//' | cut -d. -f1)"
  if [ "${NODE_MAJOR:-0}" -ge 20 ]; then
    NEED_NODE=0
    echo "    Node.js $(node -v) đã sẵn sàng."
  fi
fi

if [ "$NEED_NODE" -eq 1 ]; then
  echo "    Đang cài đặt Node.js 20 LTS..."
  if [ "$(id -u)" -eq 0 ] || [ -n "$SUDO" ]; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | $SUDO -E bash -
    $SUDO apt-get install -y nodejs
  else
    export NVM_DIR="$HOME/.nvm"
    curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
    # shellcheck disable=SC1090
    [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
    nvm install 20
    nvm use 20
  fi
fi

if ! command -v pm2 >/dev/null 2>&1; then
  echo "    Đang cài đặt PM2..."
  npm install -g pm2 || $SUDO npm install -g pm2
fi

echo "==> [2/7] Tải/Cập nhật mã nguồn từ GitHub vào ${APP_DIR}"
if [ -d "${APP_DIR}/.git" ]; then
  cd "$APP_DIR"
  git fetch origin main
  git reset --hard origin/main
else
  git clone --branch main "$REPO_URL" "$APP_DIR"
  cd "$APP_DIR"
fi

echo "==> [3/7] Tạo tệp cấu hình môi trường (.env.local)"
AUTH_SECRET_VALUE="${AUTH_SECRET:-$(openssl rand -hex 24)}"
ADMIN_PASS_VALUE="${ADMIN_PASSCODE:-admin123}"

if [ ! -f "${APP_DIR}/.env.local" ]; then
  cat > "${APP_DIR}/.env.local" <<EOF
# Firebase Database (thu-vien-hoc-lieu-so)
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyB1OVSYNjJqo3KSKxCxj2cYKx5k8f0C07I
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=thu-vien-hoc-lieu-so.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=thu-vien-hoc-lieu-so
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=thu-vien-hoc-lieu-so.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=866344463512
NEXT_PUBLIC_FIREBASE_APP_ID=1:866344463512:web:cc76a4e6ad0b1bf542f4ed
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=G-6JMJCRT64R

# Production URLs
NEXT_PUBLIC_APP_URL=${DOMAIN_WEB}
ADMIN_EMAILS=admin@hoclieuso.vn,longcdlmbtn2023@gmail.com
AUTH_SECRET=${AUTH_SECRET_VALUE}
ADMIN_PASSCODE=${ADMIN_PASS_VALUE}
EOF
  echo "    Đã tạo ${APP_DIR}/.env.local"
else
  echo "    Giữ nguyên ${APP_DIR}/.env.local hiện có"
fi

if [ ! -f "${APP_DIR}/admin-portal/.env.local" ]; then
  EXISTING_SECRET="$(grep '^AUTH_SECRET=' "${APP_DIR}/.env.local" | cut -d= -f2- || echo "${AUTH_SECRET_VALUE}")"
  EXISTING_PASS="$(grep '^ADMIN_PASSCODE=' "${APP_DIR}/.env.local" | cut -d= -f2- || echo "${ADMIN_PASS_VALUE}")"
  cat > "${APP_DIR}/admin-portal/.env.local" <<EOF
# Firebase Database (thu-vien-hoc-lieu-so)
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyB1OVSYNjJqo3KSKxCxj2cYKx5k8f0C07I
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=thu-vien-hoc-lieu-so.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=thu-vien-hoc-lieu-so
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=thu-vien-hoc-lieu-so.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=866344463512
NEXT_PUBLIC_FIREBASE_APP_ID=1:866344463512:web:cc76a4e6ad0b1bf542f4ed
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=G-6JMJCRT64R

# Production URLs
NEXT_PUBLIC_STOREFRONT_URL=${DOMAIN_WEB}
NEXT_PUBLIC_ADMIN_URL=${DOMAIN_ADMIN}
SHARED_ROOT_DIR=..
ADMIN_EMAILS=admin@hoclieuso.vn,longcdlmbtn2023@gmail.com
AUTH_SECRET=${EXISTING_SECRET}
ADMIN_PASSCODE=${EXISTING_PASS}
EOF
  echo "    Đã tạo ${APP_DIR}/admin-portal/.env.local"
else
  echo "    Giữ nguyên ${APP_DIR}/admin-portal/.env.local hiện có"
fi

echo "==> [4/7] Đồng bộ tệp slide gốc (.pptx) vào storage/private/"
mkdir -p "${APP_DIR}/storage/private" "${APP_DIR}/data" "${APP_DIR}/public/uploads/previews"
if [ ! -s "${APP_DIR}/storage/private/${PPTX_NAME}" ]; then
  echo "    Đang tải ${PPTX_NAME} từ GitHub Release..."
  if curl -fL --retry 3 -o "${APP_DIR}/storage/private/${PPTX_NAME}" "${PPTX_URL}"; then
    echo "    Đã tải xong tệp gốc (.pptx)!"
  else
    echo "    [Cảnh báo] Chưa tải được tệp .pptx từ Release. Bạn có thể upload sau trong Cổng Admin."
    rm -f "${APP_DIR}/storage/private/${PPTX_NAME}"
  fi
else
  echo "    Tệp ${PPTX_NAME} đã tồn tại sẵn."
fi

echo "==> [5/7] Cài đặt dependencies cho Web chính và Cổng Admin"
export NODE_OPTIONS="--max-old-space-size=2048"
npm install --no-audit --no-fund
npm --prefix admin-portal install --no-audit --no-fund

echo "==> [6/7] Build production cho cả 2 ứng dụng"
npm run build
npm run build:admin

echo "==> [7/7] Khởi chạy bằng PM2 (Web:${WEB_PORT} & Admin:${ADMIN_PORT})"
WEB_PORT="$WEB_PORT" ADMIN_PORT="$ADMIN_PORT" pm2 startOrReload "${APP_DIR}/ecosystem.config.cjs" --update-env
pm2 save || true

sleep 3
WEB_CODE="$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${WEB_PORT}/" || echo "000")"
ADMIN_CODE="$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${ADMIN_PORT}/" || echo "000")"

echo ""
echo "=================================================================="
echo " TRIỂN KHAI HOÀN TẤT - THƯ VIỆN HỌC LIỆU SỐ"
echo "------------------------------------------------------------------"
echo " Web khách hàng : ${DOMAIN_WEB}  (Local :${WEB_PORT} -> HTTP ${WEB_CODE})"
echo " Cổng quản trị  : ${DOMAIN_ADMIN} (Local :${ADMIN_PORT} -> HTTP ${ADMIN_CODE})"
echo " Quản lý tiến trình: pm2 status | pm2 logs"
echo "=================================================================="
