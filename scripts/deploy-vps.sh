#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Thư viện Học Liệu Số — Script triển khai tự động trên Altare VPS (Ubuntu 24.04)
# Edge Port : 26562 (Nginx reverse proxy tách host)
# Web chính : https://thuvienhoclieuso.pro.vn       -> 127.0.0.1:3000
# Cổng Admin: https://admin.thuvienhoclieuso.pro.vn -> 127.0.0.1:3001
# ==============================================================================

REPO_URL="https://github.com/Long2066/thu-vien-hoc-lieu-so.git"
APP_DIR="${APP_DIR:-/root/thu-vien-hoc-lieu-so}"
EDGE_PORT="${EDGE_PORT:-26562}"
WEB_PORT="${WEB_PORT:-3000}"
ADMIN_PORT="${ADMIN_PORT:-3001}"
DOMAIN_WEB="${DOMAIN_WEB:-https://thuvienhoclieuso.pro.vn}"
DOMAIN_ADMIN="${DOMAIN_ADMIN:-https://admin.thuvienhoclieuso.pro.vn}"
PPTX_NAME="triet-hoc-mac-lenin-chuong-2-chu-nghia-duy-vat-bien-chung.pptx"
PPTX_URL="https://github.com/Long2066/thu-vien-hoc-lieu-so/releases/download/v1.0-assets/${PPTX_NAME}"

SUDO=""
if [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null 2>&1; then
  SUDO="sudo"
fi

echo "==> [1/8] Kiểm tra git, curl, nginx và Node.js 20+"
$SUDO apt-get update -y
$SUDO apt-get install -y git curl ca-certificates openssl nginx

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
  if [ -n "$SUDO" ]; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | $SUDO -E bash -
  else
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  fi
  $SUDO apt-get install -y nodejs
fi

if ! command -v pm2 >/dev/null 2>&1; then
  echo "    Đang cài đặt PM2..."
  npm install -g pm2 || $SUDO npm install -g pm2
fi

echo "==> [2/8] Tải/Cập nhật mã nguồn từ GitHub vào ${APP_DIR}"
if [ -d "${APP_DIR}/.git" ]; then
  cd "$APP_DIR"
  git fetch origin main
  git reset --hard origin/main
else
  git clone --branch main "$REPO_URL" "$APP_DIR"
  cd "$APP_DIR"
fi

echo "==> [3/8] Tạo tệp cấu hình môi trường (.env.local)"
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
ADMIN_EMAILS=admin@hoclieuso.vn,longcdlmbtn2023@gmail.com,longk2tha123@gmail.com
AUTH_SECRET=${AUTH_SECRET_VALUE}
ADMIN_PASSCODE=${ADMIN_PASS_VALUE}
EOF
  echo "    Đã tạo ${APP_DIR}/.env.local"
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
ADMIN_EMAILS=admin@hoclieuso.vn,longcdlmbtn2023@gmail.com,longk2tha123@gmail.com
AUTH_SECRET=${EXISTING_SECRET}
ADMIN_PASSCODE=${EXISTING_PASS}
EOF
  echo "    Đã tạo ${APP_DIR}/admin-portal/.env.local"
fi

echo "==> [4/8] Đồng bộ tệp slide gốc (.pptx) vào storage/private/"
mkdir -p "${APP_DIR}/storage/private" "${APP_DIR}/data" "${APP_DIR}/public/uploads/previews"
if [ ! -s "${APP_DIR}/storage/private/${PPTX_NAME}" ]; then
  echo "    Đang tải ${PPTX_NAME} từ GitHub Release..."
  if curl -fL --retry 3 -o "${APP_DIR}/storage/private/${PPTX_NAME}" "${PPTX_URL}"; then
    echo "    Đã tải xong tệp gốc (.pptx)!"
  else
    echo "    [Cảnh báo] Chưa tải được tệp .pptx từ Release."
    rm -f "${APP_DIR}/storage/private/${PPTX_NAME}"
  fi
else
  echo "    Tệp ${PPTX_NAME} đã tồn tại sẵn."
fi

echo "==> [5/8] Cài đặt dependencies cho Web chính và Cổng Admin"
export NODE_OPTIONS="--max-old-space-size=1536"
export UV_THREADPOOL_SIZE=2
export NEXT_TELEMETRY_DISABLED=1
npm install --no-audit --no-fund
npm --prefix admin-portal install --no-audit --no-fund

echo "==> [6/8] Build production cho cả 2 ứng dụng"
npm run build
npm run build:admin

echo "==> [7/8] Cấu hình Nginx Reverse Proxy trên cổng ${EDGE_PORT}"
cat > /etc/nginx/sites-available/hoclieuso <<EOF
server {
    listen ${EDGE_PORT};
    server_name admin.thuvienhoclieuso.pro.vn;

    client_max_body_size 250M;

    location / {
        proxy_pass http://127.0.0.1:${ADMIN_PORT};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 300s;
    }
}

server {
    listen ${EDGE_PORT} default_server;
    server_name thuvienhoclieuso.pro.vn www.thuvienhoclieuso.pro.vn _;

    client_max_body_size 250M;

    location / {
        proxy_pass http://127.0.0.1:${WEB_PORT};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 300s;
    }
}
EOF

rm -f /etc/nginx/sites-enabled/default
ln -sf /etc/nginx/sites-available/hoclieuso /etc/nginx/sites-enabled/hoclieuso
nginx -t
if pgrep -x nginx >/dev/null 2>&1; then
  nginx -s reload
else
  nginx
fi

echo "==> [8/8] Khởi chạy 2 ứng dụng Next.js bằng PM2"
WEB_PORT="$WEB_PORT" ADMIN_PORT="$ADMIN_PORT" pm2 startOrReload "${APP_DIR}/ecosystem.config.cjs" --update-env
pm2 save || true

sleep 3
WEB_CODE="$(curl -s -o /dev/null -w '%{http_code}' -H 'Host: thuvienhoclieuso.pro.vn' "http://127.0.0.1:${EDGE_PORT}/" || echo "000")"
ADMIN_CODE="$(curl -s -o /dev/null -w '%{http_code}' -H 'Host: admin.thuvienhoclieuso.pro.vn' "http://127.0.0.1:${EDGE_PORT}/" || echo "000")"

echo ""
echo "=================================================================="
echo " TRIỂN KHAI HOÀN TẤT - THƯ VIỆN HỌC LIỆU SỐ"
echo "------------------------------------------------------------------"
echo " Web khách hàng : ${DOMAIN_WEB}  (Nginx :${EDGE_PORT} -> :${WEB_PORT} HTTP ${WEB_CODE})"
echo " Cổng quản trị  : ${DOMAIN_ADMIN} (Nginx :${EDGE_PORT} -> :${ADMIN_PORT} HTTP ${ADMIN_CODE})"
echo " Quản lý PM2    : pm2 status | pm2 logs"
echo "=================================================================="
