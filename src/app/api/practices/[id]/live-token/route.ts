import { NextResponse } from "next/server";
import { authenticated, failure, owned, ApiError } from "@/lib/api";
import { interviewPlan } from "@/lib/domain";
import { createLiveToken } from "@/lib/gemini";
export const maxDuration = 60;
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { db, user } = await authenticated(request);
    const { id } = await context.params;
    const { practice, admin } = await owned(id, user.id);
    if (practice.status !== "ready")
      throw new ApiError(
        "Esta práctica no está preparada o ya fue iniciada.",
        409,
      );
    const plan = interviewPlan.parse(practice.plan);
    const { error } = await db.rpc("reserve_live", { p_practice_id: id });
    if (error) throw new Error(error.message);
    try {
      const credential = await createLiveToken(plan);
      return NextResponse.json(credential, {
        headers: { "Cache-Control": "no-store" },
      });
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
