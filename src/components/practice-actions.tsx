"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2 } from "lucide-react";
export function DeletePractice({ id }: { id: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function remove() {
    if (
      !window.confirm(
        "¿Eliminar esta práctica, su transcripción y su feedback?",
      )
    )
      return;
    setBusy(true);
    try {
      const response = await fetch(`/api/practices/${id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : "No se pudo eliminar.");
      setBusy(false);
    }
  }
  return (
    <div>
      <button
        className="icon-button"
        aria-label="Eliminar práctica"
        title="Eliminar práctica"
        onClick={remove}
        disabled={busy}
      >
        <Trash2 size={17} />
      </button>
      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}
    </div>
  );
}
