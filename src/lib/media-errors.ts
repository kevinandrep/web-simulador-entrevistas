export function microphoneError(error: unknown): string {
  const name =
    error && typeof error === "object" && "name" in error ? error.name : "";
  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return "El micrófono está bloqueado. Abre los permisos del sitio junto a la dirección, permite el micrófono y vuelve a comenzar. Comprueba también los permisos del navegador en tu dispositivo.";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No encontramos un micrófono. Conecta uno o selecciona un micrófono disponible en los ajustes del navegador y vuelve a comenzar.";
    case "NotReadableError":
    case "TrackStartError":
      return "No pudimos usar el micrófono. Cierra otras aplicaciones que lo utilicen, comprueba sus permisos y vuelve a comenzar.";
    default:
      return "No pudimos abrir el micrófono. Comprueba que esté conectado y permitido en tu navegador y vuelve a comenzar.";
  }
}
