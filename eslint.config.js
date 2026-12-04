import tseslint from "typescript-eslint";
export default tseslint.config(...tseslint.configs.recommended, {
    rules: { curly: ["error", "all"], "one-var": ["error", "never"] },
    ignores: ["dist/**", "node_modules/**", "test-results/**"],
});
