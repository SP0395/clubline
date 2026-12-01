import { describe, expect, it } from "bun:test";
import { safeImageUrl, sanitizeHtml } from "../src/lib/sanitize";
import { featureMatrix, planAtLeast, planRank, sectionUnlocked } from "../src/lib/features";

describe("sanitizeHtml", () => {
  it("removes script tags", () => {
    const output = sanitizeHtml('<p>Hello</p><script>alert("x")</script>');
    expect(output).not.toContain("<script");
    expect(output).toContain("<p>Hello</p>");
  });

  it("drops javascript: links but keeps the text", () => {
    expect(sanitizeHtml('<a href="javascript:alert(1)">click</a>')).toBe("<a>click</a>");
  });

  it("keeps allowlisted formatting and safe links", () => {
    expect(sanitizeHtml("<strong>Hi</strong>")).toBe("<strong>Hi</strong>");
    expect(sanitizeHtml('<a href="https://club.com">site</a>')).toContain('rel="noopener noreferrer"');
  });

  it("escapes raw angle brackets in text", () => {
    expect(sanitizeHtml("5 < 6 and 7 > 6")).toBe("5 &lt; 6 and 7 &gt; 6");
  });
});

describe("safeImageUrl", () => {
  it("allows local paths and https only", () => {
    expect(safeImageUrl("/uploads/logo.png")).toBe("/uploads/logo.png");
    expect(safeImageUrl("https://cdn.example.com/a.jpg")).toBe("https://cdn.example.com/a.jpg");
    expect(safeImageUrl("javascript:alert(1)")).toBe("");
    expect(safeImageUrl("//evil.example.com/x.png")).toBe("");
  });
});

describe("plan gating", () => {
  it("ranks plans in order", () => {
    expect(planRank("starter")).toBe(0);
    expect(planRank("enterprise")).toBe(3);
    expect(planAtLeast("growth", "pro")).toBe(false);
    expect(planAtLeast("pro", "pro")).toBe(true);
  });

  it("locks pro sections on lower plans", () => {
    expect(sectionUnlocked({}, "starter", "bracket")).toBe(false);
    expect(sectionUnlocked({}, "growth", "bracket")).toBe(false);
    expect(sectionUnlocked({}, "pro", "bracket")).toBe(true);
    expect(sectionUnlocked({}, "starter", "hero")).toBe(true);
  });

  it("honours stored feature overrides over the defaults", () => {
    const matrix = featureMatrix({ planFeatures: { starter: { ai: true } } });
    expect(matrix.starter.ai).toBe(true);
    expect(matrix.starter.whiteLabel).toBe(false);
    expect(matrix.pro.analytics).toBe(true);
  });
});
