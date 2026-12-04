export type CourseDepth = "mais" | "180" | "360";

const depthOrder: Record<CourseDepth, number> = { mais: 0, "180": 1, "360": 2 };

export function groupCourseVersions<
  T extends {
    id: number;
    title: string;
    source: string | null;
    courseThemeId: string | null;
    courseThemeTitle: string | null;
    courseDepth: CourseDepth | null;
  },
>(courses: T[]) {
  const grouped = new Map<string, T[]>();
  for (const course of courses) {
    const key =
      course.courseThemeId && course.courseDepth
        ? JSON.stringify([course.source, course.courseThemeId])
        : String(course.id);
    const variants = grouped.get(key);
    if (variants) variants.push(course);
    else grouped.set(key, [course]);
  }

  return Array.from(grouped, ([key, variants]) => {
    variants.sort(
      (a, b) =>
        depthOrder[a.courseDepth ?? "mais"] -
        depthOrder[b.courseDepth ?? "mais"]
    );
    const defaultCourse =
      variants.find(course => course.courseDepth === "180") ?? variants[0];
    return {
      key,
      title:
        defaultCourse.courseThemeId && defaultCourse.courseDepth
          ? defaultCourse.courseThemeTitle || defaultCourse.title
          : defaultCourse.title,
      variants,
      defaultCourse,
    };
  });
}
