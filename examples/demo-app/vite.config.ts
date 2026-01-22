import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { nodePolyfills } from 'vite-plugin-node-polyfills'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    nodePolyfills({
      include: ['buffer', 'crypto', 'stream', 'util', 'process', 'events', 'string_decoder'],
      globals: {
        Buffer: true,
        global: true,
        process: true,
      },
      overrides: {
        fs: 'memfs',
      },
      protocolImports: true,
    }),
  ],
  define: {
    'process.env': {},
    global: 'globalThis',
  },
  resolve: {
    alias: {
      '@': '/src',
      'vite-plugin-node-polyfills/shims/buffer': 'buffer',
      // Ensure single instance of React and wallet adapter
      'react': path.resolve(__dirname, 'node_modules/react'),
      'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
      '@solana/wallet-adapter-react': path.resolve(__dirname, 'node_modules/@solana/wallet-adapter-react'),
      // Ensure bn.js is resolved from pnpm node_modules (not externalized)
      'bn.js': path.resolve(__dirname, '../../node_modules/.pnpm/bn.js@5.2.2/node_modules/bn.js'),
    },
    dedupe: ['react', 'react-dom', '@solana/wallet-adapter-react', '@solana/web3.js', 'bn.js'],
  },
  optimizeDeps: {
    include: ['buffer', '@solana/web3.js', '@solana/wallet-adapter-react', 'bn.js'],
    esbuildOptions: {
      define: {
        global: 'globalThis',
      },
    },
  },
  build: {
    commonjsOptions: {
      transformMixedEsModules: true,
    },
    rollupOptions: {
      onwarn(warning, warn) {
        if (warning.code === 'UNRESOLVED_IMPORT') return
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE') return
        warn(warning)
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
})
