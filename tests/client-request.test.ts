import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clientRequest, ClientRequestError } from "../src/lib/client-request";

describe("browser request recovery", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("navigator", { onLine: true });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("does not send a mutation while the browser is offline", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    await expect(clientRequest("/api/practices", {})).rejects.toThrow(
      "No tienes conexión",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps a server quota message and status for the recovery UI", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: "Cupo compartido agotado." }, { status: 429 }),
    );
    const error = await clientRequest("/api/practices", {}).catch(
      (error: unknown) => error,
    );
    expect(error).toBeInstanceOf(ClientRequestError);
    expect(error).toMatchObject({
      status: 429,
      message: "Cupo compartido agotado.",
    });
  });

  it("handles an HTML gateway failure without showing JSON parser errors", async () => {
    fetchMock.mockResolvedValue(
      new Response("<html>Bad Gateway</html>", { status: 502 }),
    );
    await expect(clientRequest("/api/practices", {})).rejects.toThrow(
      "respuesta válida",
    );
  });

  it("never retries an uncertain mutation or exposes a low-level network error", async () => {
    fetchMock.mockRejectedValue(
      new TypeError("Failed to fetch internal-details"),
    );
    await expect(clientRequest("/api/practices", {})).rejects.toThrow(
      "revisa tu historial",
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("explains timeouts and does not create another practice automatically", async () => {
    fetchMock.mockRejectedValue(new DOMException("Timeout", "TimeoutError"));
    await expect(clientRequest("/api/practices", {})).rejects.toThrow(
      "puede haberse procesado",
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("sends one mutation with a cancellation deadline and returns its result", async () => {
    fetchMock.mockResolvedValue(Response.json({ id: "fictional-practice" }));
    expect(await clientRequest("/api/practices", { consent: true })).toEqual({
      id: "fictional-practice",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/practices",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ consent: true }),
        signal: expect.any(AbortSignal),
      }),
    );
  });
});
