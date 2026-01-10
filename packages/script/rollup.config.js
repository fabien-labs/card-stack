import { defineConfig } from 'rollup';
import typescript from '@rollup/plugin-typescript';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import terser from '@rollup/plugin-terser';

export default defineConfig({
  input: 'src/card-stack.ts',
  output: [
    {
      file: 'dist/index.mjs',
      format: 'esm',
      sourcemap: false,
    },
    {
      file: 'dist/index.cjs',
      format: 'cjs',
      sourcemap: false,
    },
  ],
  plugins: [
    resolve(),
    commonjs(),
    typescript({
      tsconfig: './tsconfig.json',
      declaration: true, // Erzeugt die d.ts Dateien
      declarationDir: 'dist',
      rootDir: 'src',
      exclude: ['**/__tests__/**'],
    }),
    terser({
      compress: {
        passes: 5, // Mehrfache Optimierungsschleifen
        drop_console: true, // Konsole leeren
        pure_getters: true,
        toplevel: true, // Variablen im Modul-Scope kürzen
        unsafe_arrows: true, // Funktionen zu => umwandeln (spart Bytes)
      },
      mangle: {
        toplevel: true, // Variablennamen radikal kürzen (a, b, c)
      },
      format: {
        comments: false, // Alle Kommentare entfernen
      },
    }),
  ],
  external: ['zod'], // Zod wird nicht mit gebündelt
});
