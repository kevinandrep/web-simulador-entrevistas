import fs from "node:fs";
import { validateEnvironment } from "./deployment-config.mjs";

const deployment = process.argv.includes("--deployment");
// Never print values. Vercel reads its own environment, not a local secret file.
if (!process.env.VERCEL && fs.existsSync(".env.local"))
  process.loadEnvFile(".env.local");
const errors = validateEnvironment(process.env, { deployment });
if (errors.length) {
  console.error("Configuración pendiente (no se muestran valores):");
  errors.forEach((error) => console.error(`- ${error}`));
  process.exitCode = 1;
} else {
  console.log(
    `Configuración ${deployment ? "de despliegue" : "local"} completa.`,
  );
  console.log(
    "Se valida presencia y formato. No se llama a Gemini ni se prueban credenciales remotas.",
  );
}
