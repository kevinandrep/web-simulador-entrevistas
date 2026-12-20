import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "./supabase/config";
import { createClient } from "./supabase/server";
export const getOptionalSession = cache(async () => {
  if (!isSupabaseConfigured()) return null;
  const db = await createClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (!user || error) return null;
  return { db, user };
});

export async function requireSession() {
  const session = await getOptionalSession();
  if (!session) redirect("/login");
  return session;
}
