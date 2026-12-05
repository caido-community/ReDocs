import type { RawConfigurationOrFn } from "knip/dist/types/config.js";

const config: RawConfigurationOrFn = {
  workspaces: {
    ".": {
      entry: ["caido.config.ts", "knip.ts"],
      project: ["*.{ts,mjs}"],
      ignoreDependencies: ["tailwindcss"],
    },
    "packages/backend": {
      project: ["src/**/*.ts"],
      ignoreDependencies: ["caido"],
    },
    "packages/frontend": {
      entry: ["src/index.ts"],
      project: ["src/**/*.{ts,tsx,vue}"],
      ignoreDependencies: ["@caido/tokens"],
    },
    "packages/shared": {
      project: ["src/**/*.ts"],
    },
  },
};

export default config;
