"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  AudioLines,
  Check,
  Mic,
  MicOff,
  Square,
} from "lucide-react";
import { LiveInterview } from "@/lib/live";
import type { Practice, Transcript, Feedback } from "@/lib/domain";
import { FeedbackView } from "./feedback";
import { LIVE_DURATION_MINUTES, PRACTICE_LIMITS } from "@/lib/limits";
export function InterviewRoom({ practice }: { practice: Practice }) {
  const [status, setStatus] = useState<Practice["status"]>(
    practice.status === "live" ? "interrupted" : practice.status,
  );
  const [competencies, setCompetencies] = useState(
    practice.plan?.competencies || [],
  );
  const [feedback, setFeedback] = useState<Feedback | null>(practice.feedback);
  const [transcript, setTranscript] = useState<Transcript>(
    practice.transcript || [],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [connection, setConnection] = useState("Preparado para escucharte");
  const [remaining, setRemaining] = useState<number>(
    PRACTICE_LIMITS.liveSeconds,
  );
  const [muted, setMuted] = useState(false);
  const live = useRef<LiveInterview | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      live.current?.stop();
    };
  }, []);
  useEffect(() => {
    if (status !== "live") return;
    const timer = setInterval(
      () => setRemaining((prev) => Math.max(0, prev - 1)),
      1000,
    );
    return () => clearInterval(timer);
  }, [status]);
  async function request(path: string, body?: unknown, method = "POST") {
    const response = await fetch(`/api/practices/${practice.id}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }
  async function finish(items: Transcript, reason?: string) {
    if (!mounted.current) return;
    setStatus("interrupted");
    setBusy(true);
    setTranscript(items);
    if (reason) setError(reason);
    try {
      const result = await request("/finish", { transcript: items });
      if (mounted.current) {
        setFeedback(result.feedback);
        setStatus("completed");
      }
    } catch (error) {
      if (mounted.current)
        setError(
          error instanceof Error
            ? error.message
            : "No se pudo generar el feedback.",
        );
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  async function start() {
    setBusy(true);
    setError("");
    let connected = false;
    const room = new LiveInterview({
      onTranscript: setTranscript,
      onState: setConnection,
      onEnd: (items, reason) => {
        if (connected) void finish(items, reason);
      },
    });
    live.current = room;
    try {
      await room.requestMicrophone();
      if (status === "draft") {
        await request("", { competencies }, "PATCH");
        setStatus("ready");
      }
      const credential = await request("/live-token");
      connected = true;
      await room.connect(credential);
      if (mounted.current) {
        setStatus("live");
        setRemaining(
          Math.max(
            0,
            Math.floor(
              (new Date(credential.expiresAt).getTime() - Date.now()) / 1000,
            ),
          ),
        );
      }
    } catch (error) {
      connected = false;
      room.stop();
      setError(
        error instanceof Error
          ? error.message
          : "No pudimos abrir el micrófono.",
      );
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  const minutes = `${Math.floor(remaining / 60)
    .toString()
    .padStart(2, "0")}:${(remaining % 60).toString().padStart(2, "0")}`;
  return (
    <>
      <Link className="text-link back-link" href="/dashboard">
        <ArrowLeft size={16} />
        Mis prácticas
      </Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">Tu sala de práctica</span>
          <h1>{practice.plan?.title || "Preparación incompleta"}</h1>
          <p>
            Situaciones ficticias · Feedback cualitativo · Hasta{" "}
            {LIVE_DURATION_MINUTES} minutos
          </p>
        </div>
        <span className="pill">
          {status === "completed"
            ? "Práctica completada"
            : status === "live"
              ? "En conversación"
              : "A tu ritmo"}
        </span>
      </div>
      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}
      {feedback ? (
        <FeedbackView feedback={feedback} />
      ) : (
        <div className="room-layout">
          <section className="room-main">
            <div className="room-meta">
              <span className="status-label">
                <span className="tiny-dot" />
                {connection}
              </span>
              <span className="room-clock">{minutes}</span>
            </div>
            <div className={`room-orbit ${status === "live" ? "active" : ""}`}>
              <div className="voice-orbit">
                <div className="orbit-one" />
                <div className="orbit-two" />
                <div className="voice-core">
                  <AudioLines size={48} strokeWidth={1.5} />
                </div>
              </div>
            </div>
            <h2>
              {status === "live"
                ? "Tómate tu tiempo."
                : status === "interrupted"
                  ? "La conversación terminó."
                  : "Tu respuesta tiene espacio aquí."}
            </h2>
            <p>
              {status === "live"
                ? "Puedes interrumpir, pedir una aclaración o pensar antes de responder."
                : "Activa tu micrófono cuando estés listo. Practica sin compartir información personal."}
            </p>
            <div className="room-controls">
              {status === "draft" || status === "ready" ? (
                <button
                  className="button primary"
                  onClick={start}
                  disabled={busy || !practice.plan}
                >
                  <Mic size={18} />
                  {busy ? "Preparando la conexión…" : "Comenzar entrevista"}
                </button>
              ) : status === "live" ? (
                <>
                  <button
                    className={`button outline ${muted ? "muted-button" : ""}`}
                    onClick={() =>
                      setMuted(live.current?.toggleMute() || false)
                    }
                  >
                    {muted ? <MicOff size={18} /> : <Mic size={18} />}{" "}
                    {muted ? "Activar micrófono" : "Silenciar"}
                  </button>
                  <button
                    className="button stop-button"
                    onClick={() => live.current?.stop()}
                  >
                    <Square size={15} />
                    Finalizar
                  </button>
                </>
              ) : (
                <button
                  className="button outline"
                  disabled={busy}
                  onClick={() => void finish(transcript)}
                >
                  {busy
                    ? "Preparando feedback…"
                    : transcript.length
                      ? "Reintentar feedback"
                      : "Cerrar práctica interrumpida"}
                </button>
              )}
            </div>
            <p className="fine-print">
              El audio se envía a Gemini. Ensayo no guarda grabaciones.
            </p>
          </section>
          <aside className="room-aside">
            <h2>En esta conversación</h2>
            <p>Estos son tus focos de práctica:</p>
            <ul>
              {competencies.map((item, index) => (
                <li key={index}>
                  <Check size={16} />
                  {status === "draft" ? (
                    <input
                      aria-label={`Competencia ${index + 1}`}
                      maxLength={100}
                      minLength={2}
                      value={item}
                      onChange={(event) =>
                        setCompetencies((previous) =>
                          previous.map((value, position) =>
                            position === index ? event.target.value : value,
                          ),
                        )
                      }
                    />
                  ) : (
                    item
                  )}
                </li>
              ))}
            </ul>
            <div className="aside-note">
              <p>
                Explora un caso ficticio. Explica qué harías, por qué y cómo
                comprobarías el resultado.
              </p>
            </div>
          </aside>
        </div>
      )}
      <details className="transcript-details">
        <summary>
          Ver transcripción{" "}
          {transcript.length ? `(${transcript.length} intervenciones)` : ""}
        </summary>
        {transcript.length ? (
          transcript.map((item, index) => (
            <div className={`transcript-turn ${item.role}`} key={index}>
              <span>
                {item.role === "user" ? "Tu respuesta" : "Entrevistador"}
              </span>
              <p>{item.text}</p>
            </div>
          ))
        ) : (
          <p>
            La transcripción aparecerá cuando comience la conversación. Si
            recargaste durante una llamada, el audio anterior no puede
            recuperarse.
          </p>
        )}
      </details>
    </>
  );
}
