import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isThemePreference, resolveTheme, THEME_PREFERENCES } from "./theme";

describe("theme preference", () => {
  it("accepts only light, dark, and system", () => {
    assert.deepEqual(THEME_PREFERENCES, ["light", "dark", "system"]);
    assert.equal(isThemePreference("light"), true);
    assert.equal(isThemePreference("dark"), true);
    assert.equal(isThemePreference("system"), true);
    assert.equal(isThemePreference("auto"), false);
    assert.equal(isThemePreference(null), false);
  });

  it("resolves explicit preferences without reading the OS", () => {
    assert.equal(resolveTheme("light"), "light");
    assert.equal(resolveTheme("dark"), "dark");
  });
});
