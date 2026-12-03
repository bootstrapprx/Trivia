import { CURRENT_TERMS_VERSION } from "@shared/terms";
import { describe, expect, it, vi } from "vitest";
import { appRouter } from "../../routers";
import { resolveTriviaRoleFromFrappeRoles } from "../../_core/lmsAuth";
import type { TrpcContext } from "../../_core/context";
import * as questionQueries from "../questions/queries";

function makeCtx(role: "user" | "professor" | "admin" | null): TrpcContext {
  const now = new Date();
  return {
    req: { headers: {}, protocol: "https" } as unknown as TrpcContext["req"],
    res: { clearCookie: () => undefined } as unknown as TrpcContext["res"],
    user: role
      ? {
          id: role === "admin" ? 1 : role === "professor" ? 2 : 3,
          openId: `${role}@kodoo.online`,
          name: `Test ${role}`,
          email: `${role}@kodoo.online`,
          loginMethod: "frappe-lms",
          role,
          termsStatus: "accepted",
          termsVersion: CURRENT_TERMS_VERSION,
          termsAcceptedAt: now,
          createdAt: now,
          updatedAt: now,
          lastSignedIn: now,
        }
      : null,
  };
}

describe("Professor access & role mapping", () => {
  it("loads the question bank for signed-in students and professors", async () => {
    const listQuestions = vi
      .spyOn(questionQueries, "listQuestions")
      .mockResolvedValue([]);
    try {
      await expect(
        appRouter.createCaller(makeCtx(null)).content.questions()
      ).resolves.toEqual([]);
      expect(listQuestions).not.toHaveBeenCalled();

      await appRouter.createCaller(makeCtx("user")).content.questions();
      await appRouter.createCaller(makeCtx("professor")).content.questions();
      expect(listQuestions).toHaveBeenCalledTimes(2);
    } finally {
      listQuestions.mockRestore();
    }
  });

  it("maps Frappe roles to Trivia roles accurately", () => {
    expect(resolveTriviaRoleFromFrappeRoles(["LMS Student"])).toBe("user");
    expect(
      resolveTriviaRoleFromFrappeRoles(["LMS Student", "Course Creator"])
    ).toBe("professor");
    expect(resolveTriviaRoleFromFrappeRoles(["Trivia Reviewer"])).toBe(
      "professor"
    );
    expect(
      resolveTriviaRoleFromFrappeRoles(["Course Creator", "System Manager"])
    ).toBe("admin");
  });

  it("blocks students (user role) from accessing professor dashboard endpoints", async () => {
    const studentCaller = appRouter.createCaller(makeCtx("user"));
    await expect(studentCaller.professor.overview()).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(studentCaller.professor.kodooBridge()).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("allows professor and admin roles to access professor dashboard and kodoo.online bridge", async () => {
    const profCaller = appRouter.createCaller(makeCtx("professor"));
    const overview = await profCaller.professor.overview();
    expect(overview).toHaveProperty("totalStudents");
    expect(overview).toHaveProperty("layerReadiness");

    const bridge = await profCaller.professor.kodooBridge();
    expect(bridge.studioUrl).toContain("kodoo.online/app/concursos");

    const adminCaller = appRouter.createCaller(makeCtx("admin"));
    const adminOverview = await adminCaller.professor.overview();
    expect(adminOverview).toHaveProperty("averageAccuracy");
  });
});
