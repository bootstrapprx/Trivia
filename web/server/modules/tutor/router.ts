import { z } from "zod";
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
      return {
        answer:
          typeof content === "string"
            ? content
            : "Não consegui formular uma resposta agora. Tente novamente em instantes.",
        suggestedTopic: context.weakestSubject,
      };
    }),
});
