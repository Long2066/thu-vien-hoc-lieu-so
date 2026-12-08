const path = require("path");

const WEB_PORT = process.env.WEB_PORT || "3000";
const ADMIN_PORT = process.env.ADMIN_PORT || "3001";
const ROOT_DIR = __dirname;

module.exports = {
  apps: [
    {
      name: "hoclieuso-web",
      cwd: ROOT_DIR,
      script: path.join(ROOT_DIR, "node_modules", "next", "dist", "bin", "next"),
      args: `start -H 127.0.0.1 -p ${WEB_PORT}`,
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "900M",
      env: {
        NODE_ENV: "production",
        PORT: WEB_PORT,
        HOSTNAME: "127.0.0.1",
      },
    },
    {
      name: "hoclieuso-admin",
      cwd: path.join(ROOT_DIR, "admin-portal"),
      script: path.join(
        ROOT_DIR,
        "admin-portal",
        "node_modules",
        "next",
        "dist",
        "bin",
        "next"
      ),
      args: `start -H 127.0.0.1 -p ${ADMIN_PORT}`,
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "700M",
      env: {
        NODE_ENV: "production",
        PORT: ADMIN_PORT,
        HOSTNAME: "127.0.0.1",
      },
    },
  ],
};
