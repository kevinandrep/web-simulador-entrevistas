import { z } from "zod";
import { PRACTICE_LIMITS } from "./limits";

export const practiceInput = z.object({
  jobText: z
    .string()
    .trim()
    .min(
      40,
      "Describe las funciones y requisitos del puesto (mínimo 40 caracteres).",
    )
    .max(6000),
  level: z.enum(["basic", "intermediate", "advanced"]),
  skills: z.array(z.string().trim().min(2).max(60)).min(1).max(8),
  consent: z.literal(true),
});
export const interviewPlan = z.object({
  title: z.string().min(3).max(120),
  competencies: z.array(z.string().min(2).max(100)).min(1).max(3),
  questions: z.array(z.string().min(5).max(500)).min(2).max(5),
});
export const transcriptSchema = z
  .array(
    z.object({
      role: z.enum(["user", "interviewer"]),
      text: z.string().trim().min(1).max(6000),
    }),
  )
  .max(100)
  .refine(
    (items) => items.reduce((sum, item) => sum + item.text.length, 0) <= 30000,
    "La transcripción es demasiado larga.",
  );
export const feedbackSchema = z.object({
  summary: z.string().min(10).max(1200),
  observations: z
    .array(
      z.object({
        competency: z.string().min(2).max(100),
        status: z.enum(["strength", "practice", "insufficient"]),
        evidence: z.string().max(800),
        recommendation: z.string().min(5).max(1000),
        exercise: z.string().min(5).max(800),
      }),
    )
    .min(1)
    .max(5),
});
export type InterviewPlan = z.infer<typeof interviewPlan>;
export type Transcript = z.infer<typeof transcriptSchema>;
export type Feedback = z.infer<typeof feedbackSchema>;
export type Practice = {
  id: string;
  user_id: string;
  status: "draft" | "ready" | "live" | "completed" | "interrupted";
  job_text: string;
  level: string;
  skills: string[];
  plan: InterviewPlan | null;
  transcript: Transcript;
  feedback: Feedback | null;
  feedback_status: string;
  created_at: string;
};

export function verifyEvidence(
  feedback: Feedback,
  transcript: Transcript,
): Feedback {
  const answers = transcript
    .filter((item) => item.role === "user")
    .map((item) => item.text);
  return {
    ...feedback,
    observations: feedback.observations.map((item) => {
      const valid =
        item.evidence.trim().length > 0 &&
        answers.some((answer) => answer.includes(item.evidence));
      return valid
        ? item
        : {
            ...item,
            status: "insufficient",
            evidence: "",
            recommendation:
              "No hay una cita verificable para sustentar esta observación. Practica con un ejemplo concreto y vuelve a intentarlo.",
          };
    }),
  };
}

export function hasEnoughEvidence(transcript: Transcript) {
  return (
    transcript
      .filter((item) => item.role === "user")
      .map((item) => item.text)
      .join(" ")
      .trim().length >= 40
  );
}

export function publicError(message: string): {
  message: string;
  status: number;
} {
  if (/USER_DAILY_LIMIT|USER_QUOTA_EXHAUSTED/.test(message))
    return {
      message: `Alcanzaste el límite de ${PRACTICE_LIMITS.userDaily} prácticas de hoy. El cupo vuelve a las 00:00 UTC. Puedes explorar el ejemplo.`,
      status: 429,
    };
  if (/GLOBAL_DAILY_LIMIT|GLOBAL_QUOTA_EXHAUSTED/.test(message))
    return {
      message: `Se alcanzó el límite compartido de ${PRACTICE_LIMITS.globalDaily} prácticas de hoy. Vuelve a las 00:00 UTC. La entrevista de ejemplo sigue disponible.`,
      status: 429,
    };
  if (/LIVE_BUSY/.test(message))
    return {
      message:
        "Hay otra entrevista en curso o su reserva sigue activa. Espera unos minutos y vuelve a comenzar; tu micrófono se libera mientras esperas.",
      status: 409,
    };
  if (/RESOURCE_EXHAUSTED|429/.test(message))
    return {
      message:
        "El proveedor de IA no tiene cuota disponible ahora. Inténtalo más tarde o explora el ejemplo sin IA.",
      status: 429,
    };
  if (/FEEDBACK_BUSY/.test(message))
    return {
      message:
        "El feedback ya se está preparando. Actualiza el resultado en unos segundos.",
      status: 409,
    };
  if (/FEEDBACK_LIMIT/.test(message))
    return {
      message: "Se agotaron los dos intentos de feedback de esta práctica.",
      status: 429,
    };
  if (/NOT_FOUND/.test(message))
    return { message: "No encontramos esa práctica.", status: 404 };
  return {
    message:
      "No se pudo completar la operación. Comprueba la configuración e inténtalo más tarde.",
    status: 503,
  };
}
