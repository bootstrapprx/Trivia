import { describe, expect, it } from "vitest";
import { groupCourseVersions } from "../../../shared/courseVersions";

const variant = (
  id: number,
  courseDepth: "mais" | "180" | "360",
  courseThemeId = "T-1"
) => ({
  id,
  title: "Controle externo",
  source: "frappe-lms",
  courseThemeId,
  courseThemeTitle: "Controle e tribunais de contas",
  courseDepth,
  completedLessons: id,
});

describe("course versions", () => {
  it("groups by stable theme, orders versions, and opens 180 by default", () => {
    const groups = groupCourseVersions([
      variant(1, "360"),
      variant(2, "180"),
      variant(3, "mais"),
      variant(4, "360", "T-2"),
      { ...variant(5, "mais"), courseThemeId: null },
    ]);
    expect(
      groups.map(group => group.variants.map(course => course.id))
    ).toEqual([[3, 2, 1], [4], [5]]);
    expect(groups.map(group => group.defaultCourse.id)).toEqual([2, 4, 5]);
    expect(groups[0].variants.map(course => course.completedLessons)).toEqual([
      3, 2, 1,
    ]);
    expect(groups[0].title).toBe("Controle e tribunais de contas");
    expect(groups[2].title).toBe("Controle externo");
  });
});
