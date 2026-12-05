// Plain-language goal to a mandate draft (Gemini). The user still reviews every field.
import { draftMandate } from "@/lib/agent/reasoner";
import type { Mandate } from "@/lib/agent/types";

export async function POST(request: Request) {
  const { text, base } = (await request.json()) as { text: string; base: Mandate };
  if (!text?.trim()) return Response.json({ error: "Write the goal first" }, { status: 400 });
  try {
    return Response.json({ mandate: await draftMandate(text.slice(0, 600), base) });
  } catch (e) {
    return Response.json({ error: `Gemini could not draft this goal (${String(e).slice(0, 120)})` }, { status: 502 });
  }
}
