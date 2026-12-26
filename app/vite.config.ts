import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

const api = "http://127.0.0.1:4317";
const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: "web",
  plugins: [react(), tailwindcss()],
  // @/ is web/src: app/, shared/ and features/<name>/. @studio/ is what the app shares with the command line scripts
  resolve: { alias: { "@studio": here("../scripts/lib"), "@": here("./web/src") } },
  build: { outDir: "../dist", emptyOutDir: true },
  server: { host: "127.0.0.1", port: 5173, fs: { allow: [here("."), here("../scripts/lib")] }, proxy: { "/api": api, "/files": api, "/media": api } },
});
