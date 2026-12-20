import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "./supabase/server";
import { createAdminClient } from "./supabase/admin";
import { isSupabaseConfigured } from "./supabase/config";
import { publicError, type Practice } from "./domain";
import { z } from "zod";
import { appOrigin } from "./app-origin";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function authenticated(request: Request) {
  const origin = request.headers.get("origin");
  const expected = appOrigin(request.url);
  if (origin !== expected)
    throw new ApiError("La solicitud debe proceder de esta aplicación.", 403);
  if (!isSupabaseConfigured())
    throw new ApiError(
      "Esta instalación está en modo ejemplo. Configura Supabase para guardar prácticas.",
      503,
    );
  const db = await createClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user)
    throw new ApiError("Inicia sesión con Google para continuar.", 401);
  return { db, user };
}
export async function owned(id: string, userId: string) {
  if (!z.uuid().safeParse(id).success)
    throw new ApiError("Práctica no encontrada.", 404);
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("practices")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) throw new ApiError("Práctica no encontrada.", 404);
  return { practice: data as Practice, admin };
}
export async function readBody(request: Request) {
  if (!request.body) throw new ApiError("La solicitud está vacía.", 400);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 65536) {
      await reader.cancel();
      throw new ApiError("La solicitud es demasiado grande.", 413);
    }
    chunks.push(value);
  }
  const buffer = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const text = new TextDecoder().decode(buffer);
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError("El contenido enviado no es válido.", 400);
  }
}
export function failure(error: unknown) {
  if (error instanceof ApiError)
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  if (error instanceof z.ZodError)
    return NextResponse.json(
      { error: error.issues[0]?.message || "Revisa los campos." },
      { status: 400 },
    );
  const result = publicError(
    error instanceof Error ? error.message : String(error),
  );
  return NextResponse.json(
    { error: result.message },
    { status: result.status },
  );
}
