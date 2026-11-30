import { describe, expect, it } from "vitest";
import { sanitizeLessonContent } from "./queries";

describe("lesson content rendering", () => {
  it("preserves common learning markup and strips executable content", () => {
    const content = sanitizeLessonContent(
      '<h2>Conceito</h2><p>Texto <strong>importante</strong>.</p><script>alert(1)</script><img src="x" onerror="alert(2)"><a href="javascript:alert(3)">link</a>'
    );

    expect(content).toContain("<h2>Conceito</h2>");
    expect(content).toContain("<strong>importante</strong>");
    expect(content).not.toContain("<script");
    expect(content).not.toContain("onerror");
    expect(content).not.toContain("javascript:");
  });
});
