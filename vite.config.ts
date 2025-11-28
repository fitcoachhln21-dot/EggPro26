import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    esbuild: {
      jsx: 'transform', // Forces standard React.createElement
      jsxFactory: 'React.createElement',
      jsxFragment: 'React.Fragment',
    },
    define: {
      // Prevents crash if API_KEY is missing, defaults to empty string
      'process.env.API_KEY': JSON.stringify(env.API_KEY || ''),
    },
    server: {
      port: 5173,
      host: true
    }
  };
});