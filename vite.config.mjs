
import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { cpSync, copyFileSync } from 'node:fs';

const ROOT = import.meta.dirname;

export default defineConfig({
    base: './',

    build: {
        outDir: 'dist',
        emptyOutDir: true,
        rolldownOptions: {
            input: [resolve(ROOT, 'index.html'), resolve(ROOT, 'web/index.html'), resolve(ROOT, 'character-studio.html')],
        },
    },

    plugins: [
        {
            name: 'copy-runtime-assets',
            apply: 'build',

            closeBundle() {
                cpSync(
                    resolve(ROOT, 'assets'),
                    resolve(ROOT, 'dist/assets'),
                    { recursive: true }
                );

                copyFileSync(
                    resolve(ROOT, 'scene.json'),
                    resolve(ROOT, 'dist/scene.json')
                );
            },
        },
    ],
});
