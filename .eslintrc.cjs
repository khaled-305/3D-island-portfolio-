module.exports = {
  root: true,
  env: { browser: true, es2022: true },
  parserOptions: { sourceType: "module", ecmaFeatures: { jsx: true } },
  ignorePatterns: ["dist", "node_modules"],
  settings: { react: { version: "detect" } },
  extends: ["eslint:recommended", "plugin:react/recommended", "plugin:react/jsx-runtime", "plugin:react-hooks/recommended"],
  rules: {
    "react/prop-types": "off",
    "react/no-unknown-property": ["error", { ignore: ["fetchpriority"] }],
  },
  overrides: [
    {
      files: ["src/models/*.jsx", "src/components/{IslandExplorer,ContactFox,Flight,CourtyardActivity}.jsx"],
      rules: { "react/no-unknown-property": "off" },
    },
  ],
};
