import { expect, it, vi } from "vitest";

const { fetchCatalog, importContent, end } = vi.hoisted(() => ({
  fetchCatalog: vi.fn(),
  importContent: vi.fn(),
  end: vi.fn(),
}));

vi.mock("./client", () => ({ fetchTriviaFromFrappe: fetchCatalog }));
vi.mock("../../modules/content/queries", () => ({
  importEducationalContent: importContent,
}));
vi.mock("../../_core/db", () => ({
  getDb: async () => ({ $client: { end } }),
}));

it("imports the LMS catalog into Trivia and closes its process-local pool", async () => {
  const content = { tracks: [{ title: "Frappe course" }], questions: [] };
  fetchCatalog.mockResolvedValue(content);
  importContent.mockResolvedValue({ tracks: 1 });
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  try {
    await import("./pull-lms");
    await vi.waitFor(() => {
      expect(importContent).toHaveBeenCalledWith(content);
      expect(log).toHaveBeenCalledWith(
        '{"received":{"tracks":1,"questions":0,"materials":0},"imported":{"tracks":1}}'
      );
      expect(end).toHaveBeenCalledOnce();
    });
  } finally {
    log.mockRestore();
  }
});
