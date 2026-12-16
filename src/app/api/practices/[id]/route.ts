import { NextResponse } from "next/server";
import { authenticated, failure, owned, readBody, ApiError } from "@/lib/api";
import { interviewPlan } from "@/lib/domain";
import { z } from "zod";
type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: Request, context: Context) {
  try {
    const { db, user } = await authenticated(request);
    const { id } = await context.params;
    const { practice, admin } = await owned(id, user.id);
    if (practice.status !== "draft")
      throw new ApiError("Esta práctica ya fue confirmada.", 409);
    const input = z
      .object({
        competencies: z.array(z.string().trim().min(2).max(100)).min(1).max(3),
      })
      .parse(await readBody(request));
    const plan = interviewPlan.parse({
      ...practice.plan,
      competencies: input.competencies,
    });
    const { error: saveError } = await admin
      .from("practices")
      .update({ plan })
      .eq("id", id)
      .eq("user_id", user.id)
      .eq("status", "draft");
    if (saveError) throw saveError;
    const { error } = await db.rpc("confirm_practice", { p_practice_id: id });
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
export async function DELETE(request: Request, context: Context) {
  try {
    const { db, user } = await authenticated(request);
    const { id } = await context.params;
    const { practice } = await owned(id, user.id);
    if (practice.status === "live")
      return NextResponse.json(
        { error: "Finaliza la entrevista antes de eliminarla." },
        { status: 409 },
      );
    const { error } = await db.from("practices").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
