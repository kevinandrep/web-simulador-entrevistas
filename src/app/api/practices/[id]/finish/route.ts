import { NextResponse } from "next/server";
import { authenticated, failure, owned, readBody, ApiError } from "@/lib/api";
import {
  transcriptSchema,
  interviewPlan,
  hasEnoughEvidence,
} from "@/lib/domain";
import { generateFeedback } from "@/lib/gemini";
export const maxDuration = 60;
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await authenticated(request);
    const { id } = await context.params;
    const { practice, admin } = await owned(id, user.id);
    if (practice.feedback)
      return NextResponse.json({ feedback: practice.feedback });
    const body = (await readBody(request)) as { transcript?: unknown };
    const transcript = transcriptSchema.parse(
      practice.transcript?.length ? practice.transcript : body.transcript,
    );
    if (!hasEnoughEvidence(transcript)) {
      if (practice.status !== "live" && practice.status !== "interrupted")
        throw new ApiError("La entrevista no se ha iniciado.", 409);
      const { error: saveError } = await admin
        .from("practices")
        .update({ status: "interrupted", transcript })
        .eq("id", id)
        .eq("user_id", user.id)
        .eq("feedback_status", "pending")
        .eq("feedback_attempts", 0);
      if (saveError) throw saveError;
      throw new ApiError(
        "No hay suficiente transcripción para generar feedback. Puedes consultar el ejemplo.",
        422,
      );
    }
    const { data: claimed, error } = await admin.rpc("begin_finish", {
      p_practice_id: id,
      p_user_id: user.id,
      p_transcript: transcript,
    });
    if (error) throw new Error(error.message);
    if (!claimed)
      return NextResponse.json(
        { error: "Actualiza para consultar el resultado existente." },
        { status: 409 },
      );
    try {
      const { practice: claimedPractice } = await owned(id, user.id);
      const feedback = await generateFeedback(
        interviewPlan.parse(claimedPractice.plan),
        transcriptSchema.parse(claimedPractice.transcript),
      );
      const { error: saveError } = await admin
        .from("practices")
        .update({ feedback, feedback_status: "completed", status: "completed" })
        .eq("id", id)
        .eq("user_id", user.id);
      if (saveError) throw saveError;
      return NextResponse.json({ feedback });
    } catch (error) {
      await admin
        .from("practices")
        .update({ status: "interrupted", feedback_status: "failed" })
        .eq("id", id)
        .eq("user_id", user.id);
      throw error;
    }
  } catch (error) {
    return failure(error);
  }
}
