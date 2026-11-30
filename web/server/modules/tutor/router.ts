import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../../_core/trpc";
import { invokeLLM } from "../../services/llm";
import { buildTutorMessages } from "./prompt";
import { getTutorContext } from "./queries";

export const tutorRouter = router({
  ask: protectedProcedure
    .input(z.object({ question: z.string().min(3).max(1600) }))
    .mutation(async ({ ctx, input }) => {
      const context = await getTutorContext(ctx.user.id);
      const response = await invokeLLM({
        model: "gpt-5-mini",
        messages: buildTutorMessages(
          input.question,
          ctx.user.name || "aluno",
          context
        ),
        maxTokens: 700,
      });
      const content = response.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "The tutor did not return a text response.",
        });
      }
      return {
        answer: content.trim(),
        suggestedTopic: context.weakestSubject,
      };
    }),
});
