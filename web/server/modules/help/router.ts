import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../../_core/trpc";
import { notifyOwner } from "../../services/notify";
import { createSupportTicket, listUserSupportTickets } from "./queries";

const SUPPORT_WINDOW_MS = 10 * 60_000;
const SUPPORT_MAX_SUBMISSIONS = 5;
const supportRateMap = new Map<string, { count: number; resetAt: number }>();

function checkSupportRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = supportRateMap.get(key);
  if (!entry || entry.resetAt <= now) {
    supportRateMap.set(key, { count: 1, resetAt: now + SUPPORT_WINDOW_MS });
    return true;
  }
  if (entry.count >= SUPPORT_MAX_SUBMISSIONS) return false;
  entry.count += 1;
  return true;
}

export const submitTicketSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome.").max(140),
  email: z.string().trim().email("Informe um e-mail válido.").max(320),
  category: z.enum(["acesso", "conteudo", "tecnico", "privacidade", "outro"]),
  subject: z.string().trim().min(4, "Descreva o assunto.").max(180),
  message: z
    .string()
    .trim()
    .min(10, "Detalhe sua dúvida ou problema (mín. 10 caracteres).")
    .max(2000),
  platform: z.enum(["web", "mobile"]).default("web"),
});

export const helpRouter = router({
  submitTicket: publicProcedure
    .input(submitTicketSchema)
    .mutation(async ({ ctx, input }) => {
      const ip =
        ctx.req.ip ||
        (typeof ctx.req.headers?.["x-forwarded-for"] === "string"
          ? ctx.req.headers["x-forwarded-for"].split(",")[0]?.trim()
          : undefined) ||
        ctx.req.socket?.remoteAddress ||
        "unknown";
      const rateKey = ctx.user ? `user:${ctx.user.id}` : `ip:${ip}`;
      if (!checkSupportRateLimit(rateKey)) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message:
            "Muitos chamados enviados recentemente. Aguarde alguns minutos antes de tentar novamente.",
        });
      }

      const ticket = await createSupportTicket({
        userId: ctx.user?.id ?? null,
        name: input.name,
        email: input.email,
        category: input.category,
        subject: input.subject,
        message: input.message,
        platform: input.platform,
      });

      await notifyOwner({
        title: `[Trivia Ajuda · ${input.category}] ${input.subject}`,
        content: `Plataforma: ${input.platform}\nDe: ${input.name} (${input.email})\n\n${input.message}`,
      }).catch(() => false);

      return {
        success: true as const,
        ticket,
      };
    }),
  myTickets: protectedProcedure.query(({ ctx }) =>
    listUserSupportTickets(ctx.user.id)
  ),
});
