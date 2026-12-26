import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/**
 * Vite only exposes variables with these prefixes to client code. The
 * `PUBLIC_` prefix is required by the Orinex env table; `VITE_` is kept as the
 * Vite default so either name works.
 */
export default defineConfig({
  plugins: [react()],
  envPrefix: ["PUBLIC_", "VITE_"],
});
