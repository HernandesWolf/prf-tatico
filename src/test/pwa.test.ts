import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("pwa", () => {
  it("manifest instalável com ícones 192/512", () => {
    const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));
    expect(manifest.name).toContain("PRF TÁTICO");
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/dashboard");
    const sizes = manifest.icons.map((icon: { sizes: string }) => icon.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
  });

  it("service worker não cacheia requisições não-GET nem cross-origin", () => {
    const sw = readFileSync("public/sw.js", "utf8");
    expect(sw).toContain('request.method !== "GET"');
    expect(sw).toContain("url.origin !== self.location.origin");
    expect(sw).toContain("prf-tatico-shell-v1");
  });
});
