/// <reference types="node" />
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * BL-29 (design-system.md §6.8 "Focus visible" UX law): the design system promises a visible 2px
 * accent focus ring app-wide. Since the S-UXR token redesign this lives in the single global
 * stylesheet `src/ui/tokens.css` and is theme-aware (`var(--accent)`, so it recolours in light and
 * dark) rather than a hardcoded hex. This is a content/presence assertion — reading the stylesheet
 * off disk is the honest bar for a rule this simple (jsdom has no layout engine and Vitest stubs
 * `?raw` CSS): it exists, targets `:focus-visible`, uses the accent token, and suppresses the plain
 * `:focus` ring for mouse interaction.
 */
describe("tokens.css (BL-29 app-wide :focus-visible ring)", () => {
  function readCss(): string {
    return readFileSync(fileURLToPath(new URL("./tokens.css", import.meta.url)), "utf-8");
  }

  it("defines a 2px accent-token :focus-visible outline offset 2px", () => {
    const css = readCss();
    const match = css.match(/:focus-visible\s*\{([^}]*)\}/);
    expect(match).not.toBeNull();
    const body = match![1];
    expect(body).toMatch(/outline:\s*2px solid var\(--accent\)/i);
    expect(body).toMatch(/outline-offset:\s*2px/i);
  });

  it("suppresses the plain :focus outline for mouse interaction (standard :focus-visible pattern)", () => {
    const css = readCss();
    const match = css.match(/:focus:not\(:focus-visible\)\s*\{([^}]*)\}/);
    expect(match).not.toBeNull();
    expect(match![1]).toMatch(/outline:\s*none/i);
  });

  it("main.tsx imports the token stylesheet", () => {
    const mainPath = fileURLToPath(new URL("../main.tsx", import.meta.url));
    const src = readFileSync(mainPath, "utf-8");
    expect(src).toMatch(/import\s+["']\.\/ui\/tokens\.css["'];?/);
  });

  it("main.tsx bundles Space Grotesk 500/700 for --font-display (spec 2026-07-20 §3)", () => {
    const mainPath = fileURLToPath(new URL("../main.tsx", import.meta.url));
    const src = readFileSync(mainPath, "utf-8");
    expect(src).toMatch(/import\s+["']@fontsource\/space-grotesk\/500\.css["'];?/);
    expect(src).toMatch(/import\s+["']@fontsource\/space-grotesk\/700\.css["'];?/);
    expect(readCss()).toContain('--font-display: "Space Grotesk"');
  });
});

/**
 * «Soft Control Room» structural invariant (spec 2026-07-20 §1): depth is carried by fill steps,
 * so the v1 border tokens were deleted once every view had migrated. This walks the real source
 * tree and fails on any reintroduced read — the cheap guard that keeps outlined containers from
 * creeping back one component at a time. `--hairline` (in-container row separators) and tone
 * borders (`var(--danger)`, `var(--accent)`, …) remain legitimate and are not matched here.
 */
describe("design language — no general-purpose border token in src/", () => {
  const SELF = fileURLToPath(import.meta.url); // this file states the pattern, so it always matches

  function sourceFiles(): string[] {
    const root = fileURLToPath(new URL("..", import.meta.url));
    return readdirSync(root, { recursive: true, encoding: "utf-8" })
      .filter((p) => /\.(tsx?|css)$/.test(p))
      .map((p) => `${root}${p}`)
      .filter((p) => p !== SELF);
  }

  it("no source file reads var(--border) or var(--border-strong)", () => {
    const offenders = sourceFiles().filter((f) => /var\(--border/.test(readFileSync(f, "utf-8")));
    expect(offenders).toEqual([]);
  });
});
