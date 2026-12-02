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

  it("renders Editor.js lessons and sanitizes the resulting markup", () => {
    const content = sanitizeLessonContent(
      JSON.stringify({
        blocks: [
          { type: "header", data: { level: 2, text: "Conceito" } },
          {
            type: "paragraph",
            data: {
              text: '<b>Importante</b><a href="javascript:alert(1)">link</a><script>alert(2)</script>',
            },
          },
          {
            type: "list",
            data: {
              style: "ordered",
              items: [{ content: "Primeiro", items: ["Detalhe"] }],
            },
          },
          { type: "codeBox", data: { code: "A --&gt; B\n<script>" } },
        ],
      })
    );

    expect(content).toContain("<h2>Conceito</h2>");
    expect(content).toContain("<p><b>Importante</b>");
    expect(content).toContain(
      "<ol><li>Primeiro<ol><li>Detalhe</li></ol></li></ol>"
    );
    expect(content).toContain(
      "<pre><code>A --&gt; B\n&lt;script&gt;</code></pre>"
    );
    expect(content).not.toMatch(/javascript:|alert\(|<script|&amp;gt;/);
  });
});
