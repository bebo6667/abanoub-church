import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canGenerateHymnDraft, createHymnDraftReferences, createHymnYouTubeSearchUrl } from "@/lib/api/hymn-draft-utils";

const hymnDraftSchema = z.object({
  explanation: z.string().trim().min(1).max(2400),
  info: z.string().trim().min(1).max(2400),
});

export const generateHymnDraft = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ name: z.string().trim().min(1).max(120) }))
  .handler(async ({ data, context }) => {
    const { data: roles, error: roleError } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);

    if (roleError) {
      console.error("[hymn-draft] role lookup failed", roleError);
      throw new Error("تعذّر التحقق من الصلاحية، حاول مرة تانية.");
    }

    if (!canGenerateHymnDraft((roles ?? []).map((row) => row.role))) {
      throw new Error("إنشاء المسودة متاح للخدام والأدمن فقط.");
    }

    const { GatewayError, streamChatCompletion } = await import("@lovable.dev/ai-gateway");
    let responseText = "";

    try {
      const stream = await streamChatCompletion({
        model: "google/gemini-3.1-flash-lite",
        messages: [
          {
            role: "system",
            content:
              "أنت مساعد بحثي لخدمة شمامسة قبطية أرثوذكسية. اكتب مسودة عربية قصيرة وواضحة لتفسير اللحن ومعلوماته. لا تخترع تاريخًا أو استخدامًا طقسيًا أو مصدرًا. إذا لم تكن متأكدًا من معلومة بعينها فاكتب أنها تحتاج مراجعة كنسية. أخرج JSON صالحًا فقط بمفتاحين نصيين: explanation وinfo، بلا Markdown أو روابط أو مراجع مدعاة.",
          },
          {
            role: "user",
            content: `اسم اللحن: ${data.name}\nاكتب تفسيرًا مختصرًا في explanation ومعلومات عملية مختصرة في info، وكل واحدة لا تتجاوز فقرتين.`,
          },
        ],
        max_tokens: 750,
        temperature: 0.2,
      });

      for await (const event of stream) {
        for (const choice of event.choices) {
          responseText += choice.delta.content ?? "";
        }
      }

      const normalized = responseText.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
      const value: unknown = JSON.parse(normalized);
      const draft = hymnDraftSchema.parse(value);

      return {
        ...draft,
        youtubeSearchUrl: createHymnYouTubeSearchUrl(data.name),
        references: createHymnDraftReferences(data.name),
      };
    } catch (error) {
      if (error instanceof GatewayError) {
        console.error("[hymn-draft] gateway request failed", {
          code: error.code,
          httpStatus: error.httpStatus,
          outcome: error.outcome,
          ids: error.ids,
        });
        if (error.httpStatus === 402) {
          throw new Error("رصيد الذكاء الاصطناعي غير كافي حاليًا؛ محتوى الحقول محفوظ.");
        }
        if (error.httpStatus === 429) {
          throw new Error("فيه طلبات كتير دلوقتي؛ استنى شوية وجرب تاني.");
        }
      } else if (error instanceof SyntaxError || error instanceof z.ZodError) {
        console.error("[hymn-draft] invalid model output", error);
      } else {
        console.error("[hymn-draft] generation failed", error);
      }
      throw new Error("تعذّر إنشاء المسودة دلوقتي؛ بياناتك الحالية ما اتغيرتش.");
    }
  });