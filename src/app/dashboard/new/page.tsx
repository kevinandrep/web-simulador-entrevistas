import { Header } from "@/components/header";
import { PracticeForm } from "@/components/practice-form";
import { requireSession } from "@/lib/session";
export default async function NewPractice() {
  await requireSession();
  return (
    <>
      <Header signedIn />
      <main className="workspace shell">
        <div className="page-heading">
          <div>
            <span className="eyebrow">Prepara el terreno</span>
            <h1>¿Qué quieres ensayar hoy?</h1>
            <p>Un puesto, algunas competencias y espacio para practicar.</p>
          </div>
        </div>
        <PracticeForm />
      </main>
    </>
  );
}
