import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite sirve la app React en http://localhost:5173 (el origen que la API permite por CORS).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true }
});
