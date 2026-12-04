import { MySqlDialect } from "drizzle-orm/mysql-core";
import { describe, expect, it, vi } from "vitest";
import { getDb } from "../../_core/db";
import { normalizeContent } from "../../integrations/frappe/contentAdapter";
import { importEducationalContent, sanitizeLessonContent } from "./queries";

vi.mock("../../_core/db", () => ({ getDb: vi.fn() }));

it("updates course metadata on the same imported track and accepts a deliberate unlink", async () => {
  const lookup = vi.fn().mockReturnValue({ limit: async () => [{ id: 37 }] });
  const updateWhere = vi.fn().mockResolvedValue(undefined);
  const set = vi.fn().mockReturnValue({ where: updateWhere });
  const db = {
    select: () => ({ from: () => ({ where: lookup }) }),
    update: () => ({ set }),
    insert: vi.fn(),
  };
  vi.mocked(getDb).mockResolvedValue(db as never);

  const course = {
    title: "Controle externo",
    source: "frappe-lms",
    sourceId: "LMS-1",
  };
  for (const version of [
    {
      courseThemeId: "THEME-1",
      courseThemeTitle: "Controle",
      courseDepth: "180",
    },
    {},
    { courseThemeId: null, courseThemeTitle: null, courseDepth: null },
  ]) {
    const result = await importEducationalContent(
      normalizeContent({ tracks: [{ ...course, ...version }] })
    );
    expect(result.tracksCreated).toBe(0);
  }

  const dialect = new MySqlDialect();
  expect(
    lookup.mock.calls.map(([where]) => dialect.sqlToQuery(where).params)
  ).toEqual(Array(3).fill(["frappe-lms", "LMS-1"]));
  expect(
    updateWhere.mock.calls.map(([where]) => dialect.sqlToQuery(where).params)
  ).toEqual(Array(3).fill([37]));
  expect(set.mock.calls[0][0]).toMatchObject({
    courseThemeId: "THEME-1",
    courseThemeTitle: "Controle",
    courseDepth: "180",
  });
  expect(set.mock.calls[1][0].courseThemeId).toBeUndefined();
  expect(set.mock.calls[2][0]).toMatchObject({
    courseThemeId: null,
    courseThemeTitle: null,
    courseDepth: null,
  });
  expect(set.mock.calls[2][0].catalogVisible).toBe(1);
  await importEducationalContent(
    normalizeContent({ hiddenCourseSourceIds: ["LMS-1", "LMS-1"] })
  );
  expect(set.mock.calls[3][0]).toEqual({ catalogVisible: 0 });
  expect(dialect.sqlToQuery(updateWhere.mock.calls[3][0]).params).toEqual([
    "frappe-lms",
    "LMS-1",
  ]);
  expect(db.insert).not.toHaveBeenCalled();
});

it("keeps a shared source lesson tied to its own course version", async () => {
  const dialect = new MySqlDialect();
  const lookup = vi.fn(where => ({
    limit: async () => {
      const params = dialect.sqlToQuery(where).params;
      if (params.includes("COURSE-180")) return [{ id: 37 }];
      if (params[0] === "Controle externo") return [{ id: 12 }];
      // The source lesson is already imported in a different course.
      return params.includes(37) ? [] : [{ id: 99, trackId: 38 }];
    },
  }));
  const set = vi.fn().mockReturnValue({ where: vi.fn() });
  const values = vi.fn().mockResolvedValue([{ insertId: 101 }]);
  vi.mocked(getDb).mockResolvedValue({
    select: () => ({ from: () => ({ where: lookup }) }),
    update: () => ({ set }),
    insert: () => ({ values }),
  } as never);

  const content = normalizeContent({
    tracks: [
      {
        title: "Versão 180",
        source: "frappe-lms",
        sourceId: "COURSE-180",
        courseThemeId: "THEME-1",
        courseDepth: "180",
        modules: [
          {
            title: "Aula compartilhada",
            subject: "Controle externo",
            source: "frappe-lms",
            sourceId: "LESSON-1",
          },
        ],
      },
    ],
  });

  const result = await importEducationalContent(content);
  expect(result.modulesCreated).toBe(1);
  expect(dialect.sqlToQuery(lookup.mock.calls[2][0]).params).toEqual([
    37,
    "frappe-lms",
    "LESSON-1",
  ]);
  expect(values).toHaveBeenCalledWith(
    expect.objectContaining({ trackId: 37, sourceId: "LESSON-1" })
  );
  expect(set).toHaveBeenCalledTimes(1);
});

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
