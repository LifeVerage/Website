import path from "node:path";
import { defineConfig } from "vitest/config";

const alias = {
  "@": path.resolve(import.meta.dirname, "src"),
  "server-only": path.resolve(import.meta.dirname, "tests/empty.ts"),
};

export default defineConfig({
  test: {
    projects: [
      { resolve: { alias }, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      { resolve: { alias }, test: { name: "db", include: ["tests/db/**/*.test.ts"], testTimeout: 20000, hookTimeout: 40000, fileParallelism: false } },
      { resolve: { alias }, test: { name: "e2e", include: ["tests/e2e/**/*.test.ts"], testTimeout: 60000, hookTimeout: 60000, fileParallelism: false } },
    ],
  },
});
