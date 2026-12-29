import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  assetsInclude: ['**/*.glb'],
  // Optimize lazy scene imports together so the first visit to 3D mode
  // doesn't trigger a dependency rebuild and reload the dev page.
  optimizeDeps: {
    include: [
      '@react-three/drei/core/useAnimations.js',
      'three/examples/jsm/loaders/GLTFLoader.js',
      'three/examples/jsm/loaders/DRACOLoader.js',
      'three/examples/jsm/utils/BufferGeometryUtils.js',
    ],
  },
})
