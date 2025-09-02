import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: ["c131-2a09-bac5-30ad-5f5-00-98-17.ngrok-free.app"],
  },
});
