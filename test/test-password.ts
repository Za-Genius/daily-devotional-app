/**
 * Password used only by the test suite. Bound as ADMIN_PASSWORD in
 * vitest.config.ts so tests never depend on the gitignored .dev.vars.
 * Not a real secret — 32 chars to respect the "20+ characters" rule.
 */
export const TEST_ADMIN_PASSWORD = "test-admin-password-0123456789abcdef";
