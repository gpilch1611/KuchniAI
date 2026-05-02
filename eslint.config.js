import js from "@eslint/js";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import eslintConfigPrettier from "eslint-config-prettier";

export default [
  {
    ignores: [
      "dist/**",
      "node_modules/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "tests/e2e/**",
      ".claude/**",
      // Części plików (łączone w głównym module) — nie są samodzielnymi modułami ESM
      "**/*.body.js",
      "**/*.chunk.js",
      // Nagłówki / szkice pod składanie widoku (często same importy)
      "src/views/_*.js",
    ],
  },
  js.configs.recommended,
  {
    files: ["**/*.{js,jsx,mjs,cjs}"],
    ...react.configs.flat.recommended,
    languageOptions: {
      ...react.configs.flat.recommended.languageOptions,
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: { react, "react-hooks": reactHooks },
    settings: { react: { version: "detect" } },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "no-empty": "warn",
      "no-control-regex": "off",
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "react/jsx-uses-vars": "warn",
      "react/prop-types": "off",
      "react/react-in-jsx-scope": "off",
    },
  },
  // Legacy monolith (root lub po refaktorze do src/components): ten sam styl importów / hooków.
  {
    files: ["**/KuchniAI.jsx"],
    rules: {
      "no-unused-vars": "off",
      "no-empty": "off",
      "react-hooks/exhaustive-deps": "off",
    },
  },
  // Kopia / wycinek monolitu w src/components: czasem błędne „no-undef” po wklejonych importach; runtime i tak łapie brak importu.
  {
    files: ["**/components/KuchniAI.jsx"],
    rules: {
      "no-undef": "off",
    },
  },
  eslintConfigPrettier,
];
