import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
    publicDir: 'resources/views',
    envDir: process.env.VITE_ENV_DIR || '.',
    cacheDir: process.env.VITE_CACHE_DIR || 'node_modules/.vite',
    build: {
        outDir: process.env.VITE_OUT_DIR || 'dist',
    },
    plugins: [
        vue({
            template: {
                transformAssetUrls: {
                    base: null,
                    includeAbsolute: false,
                },
            },
        }),
        tailwindcss(),
    ],
});
