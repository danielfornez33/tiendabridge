import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Supabase client + RPC responses are untyped until `supabase gen types`
      // is run; `any` is the deliberate escape hatch for that data.
      "@typescript-eslint/no-explicit-any": "warn",
      // Standard data-loading-in-effect pattern is used throughout the app
      // (fetch then setState); the synchronous-cascade warning is a false
      // positive for async loaders.
      "react-hooks/set-state-in-effect": "warn",
      // `new Date()` / Math.random() for metrics & RNG in server components
      // (async render) is fine; the purity rule targets client render.
      "react-hooks/purity": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
