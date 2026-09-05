import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const vendorChunks: Record<string, string> = {
  react: "vendor-react",
  "react-dom": "vendor-react",
  "react-router-dom": "vendor-react",
  "@reduxjs/toolkit": "vendor-state",
  "react-redux": "vendor-state",
  axios: "vendor-state",
  antd: "vendor-antd",
  "@ant-design/icons": "vendor-antd",
  recharts: "vendor-charts",
  reactflow: "vendor-flow",
  formik: "vendor-forms",
  yup: "vendor-forms",
};

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1300,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) {
            return;
          }

          const normalizedId = id.replace(/\\/g, "/");

          for (const [packageName, chunkName] of Object.entries(vendorChunks)) {
            if (normalizedId.includes(`/node_modules/${packageName}/`)) {
              return chunkName;
            }
          }
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: true,
        ws: true,
      },
    },
  },
});
