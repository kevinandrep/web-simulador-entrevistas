import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { appOrigin } from "@/lib/app-origin";

export async function GET(request: NextRequest) {
  let origin: string;
  try {
    origin = appOrigin(request.url);
  } catch {
    return NextResponse.json(
      { error: "Configura APP_ORIGIN con el origen de la aplicación." },
      { status: 503 },
    );
  }
  const code = request.nextUrl.searchParams.get("code");
  if (code && isSupabaseConfigured()) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/dashboard", origin));
  }
  return NextResponse.redirect(new URL("/login?error=oauth", origin));
}
