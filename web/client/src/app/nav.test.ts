import { describe, expect, it } from "vitest";
import { pathForView, viewFromPath, visibleNavGroups } from "@/app/nav";

describe("random questions route", () => {
  it("maps the dedicated path to the randomized questions view", () => {
    expect(pathForView("randomQuestions")).toBe("/questoes-aleatorias");
    expect(viewFromPath("/questoes-aleatorias")).toBe("randomQuestions");
    expect(viewFromPath("/questoes-aleatorias/")).toBe("randomQuestions");
  });

  it("shows the new page in the study navigation", () => {
    expect(
      visibleNavGroups("student").flatMap(group => group.items).some(item =>
        item.id === "randomQuestions" && item.label === "Perguntas aleatórias"
      )
    ).toBe(true);
  });
});
