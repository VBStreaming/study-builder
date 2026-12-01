import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// The local API only accepts Host 127.0.0.1:4317 and either no Origin or exactly
// http://localhost:5173. Proxied requests are server-to-server, so send the target
// Host and drop the browser Origin.
function apiProxy(target: string) {
  return {
    target,
    changeOrigin: true,
    configure: (proxy: { on: (ev: "proxyReq", fn: (req: { removeHeader: (h: string) => void }) => void) => void }) => {
      proxy.on("proxyReq", (req) => req.removeHeader("origin"));
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  // The local API (packages/* loop) listens on 127.0.0.1:4317. The dev server proxies
  // /api there so the browser never needs CORS. Override with SB_API_TARGET.
  const target = process.env.SB_API_TARGET ?? "http://127.0.0.1:4317";
  return {
    plugins: [react()],
    server: {
      host: "127.0.0.1",
      port: Number(process.env.PORT ?? 5173),
      proxy: env.VITE_API_BASE ? undefined : { "/api": apiProxy(target) },
    },
    preview: { host: "127.0.0.1", port: 4173, proxy: { "/api": apiProxy(target) } },
  };
});
