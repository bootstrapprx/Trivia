import { describe, expect, it } from "vitest";
import { resolveQuestionContent, splitParagraphs } from "./supporting-text";

describe("resolveQuestionContent", () => {
  it("returns null supportingText when absent or empty", () => {
    expect(resolveQuestionContent({ prompt: "Qual a capital?" })).toEqual({
      supportingText: null,
      prompt: "Qual a capital?",
    });
    expect(
      resolveQuestionContent({ prompt: "Qual a capital?", supportingText: "   " })
    ).toEqual({
      supportingText: null,
      prompt: "Qual a capital?",
    });
  });

  it("normalizes explicit HTML supportingText without leaving tags", () => {
    const resolved = resolveQuestionContent({
      supportingText:
        "<p><strong>Texto de apoio</strong></p><p>Primeiro parágrafo.<br/>Segunda linha.</p><p>Segundo parágrafo &amp; fim.</p>",
      prompt: "No trecho acima, o termo destacado é:",
    });
    expect(resolved.supportingText).toBe(
      "Primeiro parágrafo.\nSegunda linha.\n\nSegundo parágrafo & fim."
    );
    expect(resolved.prompt).toBe("No trecho acima, o termo destacado é:");
  });

  it("extracts embedded trivia-supporting-passage from prompt when present", () => {
    const resolved = resolveQuestionContent({
      prompt:
        '<div class="trivia-supporting-passage"><p><strong>Texto de apoio</strong></p><p>SEGUNDO a Organização, para que o organismo funcione bem...</p></div><hr><p>No trecho "SEGUNDO a Organização", a palavra é:</p>',
    });
    expect(resolved.supportingText).toBe(
      "SEGUNDO a Organização, para que o organismo funcione bem..."
    );
    expect(resolved.prompt).toBe(
      '<p>No trecho "SEGUNDO a Organização", a palavra é:</p>'
    );
  });
});

describe("splitParagraphs", () => {
  it("splits text into non-empty paragraphs", () => {
    expect(splitParagraphs("Parágrafo 1\n\nParágrafo 2\n\n")).toEqual([
      "Parágrafo 1",
      "Parágrafo 2",
    ]);
  });
});
