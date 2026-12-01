import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// Unit tests for server-side logic (adapters, AI parsing, filters). They run in Node, with no
// browser, database or network: those are mocked in each test.
export default defineConfig({
  resolve: {
    // Same "@/..." import alias as tsconfig.json.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // Tests never read the real .env: anything they need is set with vi.stubEnv.
    unstubEnvs: true,
    unstubGlobals: true,
    restoreMocks: true,
  },
});
