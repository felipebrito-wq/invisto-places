import { defineConfig } from "vitest/config";

// Engine/server tests run in node, rooted at the repo (not the client/ Vite root).
export default defineConfig({
  test: {
    environment: "node",
    include: ["engine/**/*.test.ts", "server/**/*.test.ts"],
  },
});
