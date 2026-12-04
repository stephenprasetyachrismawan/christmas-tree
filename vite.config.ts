import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Base './' memastikan app berjalan lancar baik di custom domain (root)
// maupun di subpath GitHub Pages (https://<user>.github.io/christmas-tree/)
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/three') || id.includes('@react-three')) {
            return 'three';
          }
          if (id.includes('node_modules/firebase') || id.includes('@firebase')) {
            return 'firebase';
          }
          return undefined;
        },
      },
    },
  },
})
