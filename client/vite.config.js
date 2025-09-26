import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist', // where the production build goes
  },
  server: {
    host: true, // only matters for dev
    port: 3000, // only matters for dev
  }
});

