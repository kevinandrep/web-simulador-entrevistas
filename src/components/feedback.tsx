import { Check, CornerDownRight, Sparkles, Search } from "lucide-react";
import type { Feedback } from "@/lib/domain";
const labels = {
  strength: "Fortaleza observada",
  practice: "Para seguir practicando",
  insufficient: "Evidencia insuficiente",
};
export function FeedbackView({ feedback }: { feedback: Feedback }) {
  return (
    <div className="feedback-content">
      <div className="summary">
        <Sparkles size={22} />
        <div>
          <h2>Lo que te llevas de esta práctica</h2>
          <p>{feedback.summary}</p>
        </div>
      </div>
      <div className="observations">
        {feedback.observations.map((item, index) => (
          <article
            className={`observation ${item.status}`}
            key={`${item.competency}-${index}`}
          >
            <div className="observation-top">
              <span className="status-label">
                {item.status === "strength" ? (
                  <Check size={15} />
                ) : (
                  <Search size={15} />
                )}
                {labels[item.status]}
              </span>
              <span className="item-number">0{index + 1}</span>
            </div>
            <h3>{item.competency}</h3>
            {item.evidence && <blockquote>“{item.evidence}”</blockquote>}
            <p>{item.recommendation}</p>
            <div className="exercise">
              <CornerDownRight size={18} />
              <div>
                <strong>Tu siguiente ejercicio</strong>
                <p>{item.exercise}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
      <p className="muted fine-print">
        Estas observaciones describen las respuestas de esta práctica. No
        determinan tu capacidad profesional ni predicen una contratación.
      </p>
    </div>
  );
}
