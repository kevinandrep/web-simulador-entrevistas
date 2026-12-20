import { NextResponse } from "next/server";
import { authenticated, failure, readBody, ApiError } from "@/lib/api";
import { practiceInput } from "@/lib/domain";
import { prepareInterview } from "@/lib/gemini";
import { createAdminClient } from "@/lib/supabase/admin";
export const maxDuration = 60;
export async function POST(request: Request) {
  try {
    const { db, user } = await authenticated(request);
    const input = practiceInput.parse(await readBody(request));
    if (!process.env.GEMINI_API_KEY)
      throw new ApiError(
        "La IA no está configurada. Explora la entrevista de ejemplo.",
        503,
      );
    const { data: id, error } = await db.rpc("reserve_practice", {
      p_job_text: input.jobText,
      p_level: input.level,
      p_skills: input.skills,
    });
    if (error) throw new Error(error.message);
    const admin = createAdminClient();
    try {
      const plan = await prepareInterview(input);
      const { error: saveError } = await admin
        .from("practices")
        .update({ plan })
        .eq("id", id)
        .eq("user_id", user.id);
      if (saveError) throw saveError;
      return NextResponse.json({ id, plan }, { status: 201 });
    } catch (error) {
      await admin
        .from("practices")
        .update({ status: "interrupted" })
        .eq("id", id)
        .eq("user_id", user.id);
      throw error;
    }
  } catch (error) {
    return failure(error);
  }
}
