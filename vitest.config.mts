import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const src = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": src,
      // Next.js supplies this module; outside Next it only throws.
      "server-only": `${src}/test/empty.ts`,
    },
  },
});
