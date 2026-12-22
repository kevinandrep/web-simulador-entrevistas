import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { themeBootstrap, THEME_STORAGE_KEY } from "../src/lib/theme";

function boot(
  preference: string | null,
  systemDark: boolean,
  blocked = false,
  mediaSupported = true,
) {
  const root = {
    dataset: {} as Record<string, string>,
    style: {} as Record<string, string>,
  };
  runInNewContext(themeBootstrap, {
    document: { documentElement: root },
    window: mediaSupported
      ? { matchMedia: () => ({ matches: systemDark }) }
      : {},
    localStorage: {
      getItem(key: string) {
        expect(key).toBe(THEME_STORAGE_KEY);
        if (blocked) throw new Error("Storage unavailable");
        return preference;
      },
    },
  });
  return root;
}

describe("theme before first paint", () => {
  it.each([
    ["dark", false, "dark"],
    ["light", true, "light"],
    [null, true, "dark"],
    ["unknown", false, "light"],
  ] as const)(
    "resolves preference %s and system %s to %s",
    (preference, systemDark, expected) => {
      const root = boot(preference, systemDark);
      expect(root.dataset.theme).toBe(expected);
      expect(root.style.colorScheme).toBe(expected);
    },
  );
  it("falls back to the system when storage is blocked", () => {
    expect(boot(null, true, true).dataset.theme).toBe("dark");
  });
  it("renders safely without color-scheme media support", () => {
    expect(boot(null, false, false, false).dataset.theme).toBe("light");
  });
});
