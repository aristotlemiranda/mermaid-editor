import { resolve } from "node:path";
import { defineConfig, normalizePath } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const customDataDir = process.env.MERMAID_DATA_DIR;

export default defineConfig({
  plugins: [viteSingleFile()],
  publicDir: false,
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "admin.json",
        "users.json",
        "session-config.json",
        "audit.json",
        "audit-*.json",
        ".workspace-*.tmp",
        "**/data/{drafts,saved}/**",
        ...(customDataDir
          ? [`${normalizePath(resolve(customDataDir))}/{drafts,saved}/**`]
          : []),
      ],
    },
  },
  build: {
    target: "es2022",
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
