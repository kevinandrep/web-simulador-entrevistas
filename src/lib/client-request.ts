export class ClientRequestError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ClientRequestError";
  }
}

/** Never retries a mutation: a lost response can still mean the server completed it. */
export async function clientRequest<T>(
  url: string,
  body?: unknown,
  method = "POST",
): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new ClientRequestError(
      "No tienes conexión. Recupera internet y vuelve a intentarlo.",
      0,
    );
  }
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(70000),
    });
  } catch (error) {
    const timeout =
      error instanceof Error &&
      ["TimeoutError", "AbortError"].includes(error.name);
    throw new ClientRequestError(
      timeout
        ? "La respuesta está tardando demasiado. Comprueba tu historial antes de repetir la operación; puede haberse procesado."
        : "No pudimos conectar. Comprueba internet. Si estabas preparando una entrevista, revisa tu historial antes de repetirla.",
      0,
    );
  }
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new ClientRequestError(
      "No recibimos una respuesta válida. Inténtalo más tarde; si preparabas una entrevista, revisa primero tu historial.",
      response.status,
    );
  }
  if (!response.ok) {
    const message =
      data &&
      typeof data === "object" &&
      "error" in data &&
      typeof data.error === "string"
        ? data.error
        : "No se pudo completar la operación. Inténtalo más tarde.";
    throw new ClientRequestError(message, response.status);
  }
  return data as T;
}
