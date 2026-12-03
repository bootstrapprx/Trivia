import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { QuestionText } from "./QuestionText";

describe("question typography", () => {
  it("keeps a numeric matrix aligned without changing its values", () => {
    const html = renderToStaticMarkup(
      createElement(QuestionText, {
        text: "Some A e B = [9 8 7; −6 5 4; 3 2 1].",
      })
    );
    expect(html).toContain('class="question-matrix"');
    expect(html).toContain(
      "<span> 9 8 7</span><span>−6 5 4</span><span> 3 2 1</span>"
    );
  });

  it("leaves ordinary brackets and inequalities as text", () => {
    const html = renderToStaticMarkup(
      createElement(QuestionText, { text: "Se x < y\n[0; infinito]" })
    );
    expect(html).not.toContain("question-matrix");
    expect(html).toContain("Se x &lt; y\n[0; infinito]");
  });
});
