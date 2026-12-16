import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { Header } from "@/components/header";
import { FeedbackView } from "@/components/feedback";
import { exampleFeedback, exampleTranscript } from "@/lib/examples";
export default function Example() {
  return (
    <>
      <Header />
      <main className="workspace shell">
        <div className="page-heading">
          <div>
            <span className="eyebrow">Explora antes de empezar</span>
            <h1>Así se ve una práctica.</h1>
            <p>Frontend junior · Situación ficticia · Ejemplo precargado</p>
          </div>
          <Link href="/login" className="button primary">
            Crear mi práctica
            <ArrowRight size={17} />
          </Link>
        </div>
        <div className="notice">
          <BookOpen size={19} />
          <p>
            Este ejemplo está escrito previamente. No utiliza IA, no activa tu
            micrófono y no consume cuota.
          </p>
        </div>
        <div className="example-layout">
          <section className="transcript-panel">
            <h2>La conversación</h2>
            {exampleTranscript.map((item, index) => (
              <div className={`transcript-turn ${item.role}`} key={index}>
                <span>
                  {item.role === "user"
                    ? "Candidato ficticio"
                    : "Entrevistador"}
                </span>
                <p>{item.text}</p>
              </div>
            ))}
          </section>
          <FeedbackView feedback={exampleFeedback} />
        </div>
      </main>
    </>
  );
}
