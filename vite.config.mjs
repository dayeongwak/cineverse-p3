
import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { cpSync, copyFileSync } from 'node:fs';

const ROOT = import.meta.dirname;

export default defineConfig({
    input: resolve(ROOT, 'web/index.html'),

    build: {
        outDir: 'dist',
        emptyOutDir: true,
    },

    plugins: [
        {
            name: 'copy-starter-assets',
            apply: 'build',

            closeBundle() {
                cpSync(
                    resolve(ROOT, 'assets'),
                    resolve(ROOT, 'dist/assets'),
                    { recursive: true }
                );

                cpSync(
                    resolve(ROOT, 'docs'),
                    resolve(ROOT, 'dist/docs'),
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
