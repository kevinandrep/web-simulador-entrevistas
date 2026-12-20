import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { appOrigin } from "@/lib/app-origin";

export async function POST(request: NextRequest) {
  let origin: string;
  try {
    origin = appOrigin(request.url);
  } catch {
    return NextResponse.json(
      { error: "Configura APP_ORIGIN con el origen de la aplicación." },
      { status: 503 },
    );
  }
  if (request.headers.get("origin") !== origin) {
    return NextResponse.json(
      { error: "Origen no permitido." },
      { status: 403 },
    );
  }
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/", origin), 303);
}
