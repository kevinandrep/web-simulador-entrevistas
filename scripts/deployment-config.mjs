/** @param {Record<string, string | undefined>} env @param {{ deployment?: boolean }} options */
export function validateEnvironment(env, { deployment = false } = {}) {
  const errors = [];
  const required = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "GEMINI_API_KEY",
    "GEMINI_LIVE_MODEL",
    "GEMINI_TEXT_MODEL",
    "APP_ORIGIN",
  ];
  for (const name of required) {
    if (!env[name]?.trim()) errors.push(`Falta ${name}.`);
  }
  for (const name of ["NEXT_PUBLIC_SUPABASE_URL", "APP_ORIGIN"]) {
    const value = env[name]?.trim();
    if (!value) continue;
    try {
      const url = new URL(value);
      if (
        !["https:", "http:"].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.pathname !== "/" ||
        url.search ||
        url.hash
      )
        throw new Error();
      if (
        deployment &&
        (url.protocol !== "https:" ||
          ["localhost", "127.0.0.1"].includes(url.hostname))
      )
        throw new Error();
    } catch {
      errors.push(
        `${name} debe ser un origen válido${deployment ? " HTTPS público" : ""}, sin rutas ni credenciales.`,
      );
    }
  }
  for (const [name, value] of Object.entries(env)) {
    if (!name.startsWith("NEXT_PUBLIC_") || !value) continue;
    const privateValues = [
      env.SUPABASE_SERVICE_ROLE_KEY,
      env.GEMINI_API_KEY,
    ].filter(Boolean);
    let elevatedJwt = false;
    if (value.startsWith("eyJ")) {
      try {
        elevatedJwt =
          JSON.parse(
            Buffer.from(value.split(".")[1], "base64url").toString("utf8"),
          ).role === "service_role";
      } catch {
        /* This is only a leak-prevention check, never authentication. */
      }
    }
    if (
      value.startsWith("sb_secret_") ||
      elevatedJwt ||
      privateValues.includes(value)
    ) {
      errors.push(
        `${name} contiene una credencial privada. No puede publicarse en el navegador.`,
      );
    }
  }
  return errors;
}
