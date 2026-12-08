#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/root/thu-vien-hoc-lieu-so}"
EDGE_PORT="${EDGE_PORT:-26562}"
WEB_PORT="${WEB_PORT:-3000}"
ADMIN_PORT="${ADMIN_PORT:-3001}"
CLIPROXY_PORT="${CLIPROXY_PORT:-8317}"

echo "==> [1/4] Di chuyển CLI Proxy API Server (nếu đang giữ cổng ${EDGE_PORT}) sang 127.0.0.1:${CLIPROXY_PORT}"
if [ -f /opt/cliproxyapi/config.yaml ] && grep -q "port: ${EDGE_PORT}" /opt/cliproxyapi/config.yaml; then
  sed -i "s/port: ${EDGE_PORT}/port: ${CLIPROXY_PORT}/" /opt/cliproxyapi/config.yaml
  pkill -f cli-proxy-api || true
  sleep 2
  echo "    Đã chuyển cli-proxy-api sang cổng ${CLIPROXY_PORT} (giữ nguyên hoạt động tại vps-3vwj.go.altare.global)."
fi

echo "==> [2/4] Cấu hình Nginx Reverse Proxy trên cổng ${EDGE_PORT}"
cat > /etc/nginx/sites-available/hoclieuso <<EOF
server {
    listen ${EDGE_PORT};
    server_name vps-3vwj.go.altare.global;

    client_max_body_size 100M;

    location / {
        proxy_pass http://127.0.0.1:${CLIPROXY_PORT};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        proxy_read_timeout 300s;
    }
}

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

echo "==> [3/4] Khởi chạy 2 ứng dụng Next.js bằng PM2"
cd "$APP_DIR"
WEB_PORT="$WEB_PORT" ADMIN_PORT="$ADMIN_PORT" pm2 startOrReload "${APP_DIR}/ecosystem.config.cjs" --update-env
pm2 save || true

echo "==> [4/4] Kiểm tra phản hồi HTTP nội bộ"
sleep 4
WEB_CODE="$(curl -s -o /dev/null -w '%{http_code}' -H 'Host: thuvienhoclieuso.pro.vn' "http://127.0.0.1:${EDGE_PORT}/" || echo "000")"
ADMIN_CODE="$(curl -s -o /dev/null -w '%{http_code}' -H 'Host: admin.thuvienhoclieuso.pro.vn' "http://127.0.0.1:${EDGE_PORT}/" || echo "000")"
PROXY_CODE="$(curl -s -o /dev/null -w '%{http_code}' -H 'Host: vps-3vwj.go.altare.global' "http://127.0.0.1:${EDGE_PORT}/" || echo "000")"

echo "DONE: WEB=${WEB_CODE} | ADMIN=${ADMIN_CODE} | CLIPROXY=${PROXY_CODE}"
pm2 status
