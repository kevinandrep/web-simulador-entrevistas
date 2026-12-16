import { notFound } from "next/navigation";
import { z } from "zod";
import { Header } from "@/components/header";
import { InterviewRoom } from "@/components/interview-room";
import { requireSession } from "@/lib/session";
import type { Practice } from "@/lib/domain";
export default async function PracticePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { db } = await requireSession();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data, error } = await db
    .from("practices")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) notFound();
  return (
    <>
      <Header signedIn />
      <main className="workspace shell">
        <InterviewRoom practice={data as Practice} />
      </main>
    </>
  );
}
