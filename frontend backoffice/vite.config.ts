import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig({
    plugins: [react(), tailwindcss()],
    resolve: {
        alias: { "@": path.resolve(import.meta.dirname, "src") },
    },
    server: {
        port: 5173,
        // Le front appelle /api et /uploads : Vite les redirige vers l'API NestJS
        proxy: {
            "/api": "http://localhost:4000",
            "/uploads": "http://localhost:4000",
        },
    },
});
