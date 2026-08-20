import assert from "node:assert/strict";
import { test } from "node:test";
import { contrastRatio, MODES, PALETTE_NAMES, paletteFor } from "./palettes.ts";

test("contrastRatio matches known WCAG anchors", () => {
  assert.equal(Math.round(contrastRatio("#000000", "#ffffff")), 21);
  assert.equal(Math.round(contrastRatio("#ffffff", "#ffffff")), 1);
});

for (const mode of MODES) {
  for (const name of PALETTE_NAMES) {
    test(`${name}/${mode} is legible`, () => {
      const p = paletteFor(name, mode);

      const checks: [string, number, string, string][] = [
        ["ink on background", 7, p.ink, p.background],
        ["ink on paper", 7, p.ink, p.paper],
        ["muted on background", 4.5, p.muted, p.background],
        ["accent on background", 3, p.accent, p.background],
        ["ink on accentSoft", 4.5, p.ink, p.accentSoft],
      ];

      for (const [label, min, a, b] of checks) {
        const ratio = contrastRatio(a, b);
        assert.ok(ratio >= min, `${label}: ${ratio.toFixed(2)} < ${min} (${a} vs ${b})`);
      }

      for (const colour of p.series) {
        const ratio = contrastRatio(colour, p.background);
        assert.ok(ratio >= 3, `series ${colour}: ${ratio.toFixed(2)} < 3`);
      }
    });
  }
}

test("dark mode is actually darker than light mode", () => {
  for (const name of PALETTE_NAMES) {
    const light = paletteFor(name, "light");
    const dark = paletteFor(name, "dark");

    assert.ok(
      contrastRatio(light.background, "#ffffff") < contrastRatio(dark.background, "#ffffff"),
      `${name}: dark background is not darker`,
    );
  }
});

test("an unknown palette name falls back without throwing", () => {
  const p = paletteFor("does-not-exist", "dark");

  assert.equal(p.background, paletteFor("notebook", "dark").background);
});
