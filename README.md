# Ensayo

Demo de portafolio para practicar entrevistas por voz en español. Combina una convocatoria pública y competencias seleccionadas con una conversación breve y feedback cualitativo. Está diseñada para situaciones ficticias y personas adultas, sin subir archivos ni CV.

## Desarrollo

Requiere Node.js 22.12 o posterior compatible con Next.js y pnpm 11.8.0.

```sh
pnpm install
pnpm dev
```

Abre http://localhost:3000. Sin credenciales puedes recorrer inicio, login, privacidad y `/example`: este último contiene una conversación y feedback escritos previamente, sin llamadas de IA ni micrófono. Las pantallas privadas requieren una cuenta real de Supabase.

Para activar Google, PostgreSQL y Gemini sigue [docs/SETUP.md](docs/SETUP.md). Copia `.env.example` a `.env.local` y completa los valores localmente. No compartas claves en el chat ni las subas a GitHub.

Para publicar la demo de pruebas sigue [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). El acceso está abierto a cuentas Google; no se configuró una lista de invitados. `vercel.json` define un build con comprobaciones y `pnpm verify:env` permite revisar la configuración local sin mostrar claves ni consumir IA.

## Comprobaciones

```sh
pnpm typecheck
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
pnpm build
```

Los tests públicos de Playwright no consumen cuota de IA. La comprobación de voz real y las pruebas de RLS necesitan credenciales y se describen en [docs/VALIDATION.md](docs/VALIDATION.md). Los tests de navegador no demuestran la calidad de la retroalimentación ni sustituyen la evaluación con ejemplos revisados.

Consulta [docs/IMPLEMENTATION-STATUS.md](docs/IMPLEMENTATION-STATUS.md) para distinguir lo verificado de lo pendiente. El entorno de implementación no pudo descargar los SDK ni completar un build; será necesario ejecutar `pnpm install` en un entorno con red y conservar el lockfile resultante.

## Qué hace cada parte

- `src/app`: rutas, páginas y endpoints del servidor.
- `src/components`: formularios, sala de voz e interfaz.
- `src/lib`: reglas de entrada, evidencia, acceso a Supabase y Gemini.
- `public/audio`: AudioWorklet que transforma el micrófono a PCM sin reproducirlo localmente.
- `supabase/migrations`: esquema, aislamiento y reservas atómicas de cuota.

El navegador transmite audio directamente a Gemini con un token temporal restringido. Next.js prepara la entrevista, emite ese token y genera el feedback. PostgreSQL conserva la configuración, transcripción textual, resultado y contadores de uso. Las grabaciones no se almacenan en la aplicación.

## Límites conocidos

Tres preparaciones diarias por usuario, cinco globales al día UTC, una sesión de voz simultánea y 300 segundos por token. Estos límites de pruebas permiten hasta 15 minutos de audio al día por usuario y hasta 25 minutos globales. El cupo se consume al preparar la entrevista, también si falla el proveedor; así se evita multiplicar llamadas con reintentos. Los tokens emitidos no pueden revocarse inmediatamente desde el navegador; el lease se conserva hasta su expiración. La expiración efectiva del proveedor debe verificarse antes de abrir la demo a terceros.

Si ya aplicaste la migración inicial, ejecuta solamente `supabase/migrations/202612190001_testing_limits.sql` para activar los nuevos límites en Supabase. Conserva el historial y los contadores: si llevas una práctica hoy, quedan dos del nuevo cupo personal, sujeto al cupo global. Para una instalación nueva aplica ambas migraciones en orden. La configuración compartida del frontend y del token está en `src/lib/limits.ts`; los valores de SQL deben mantenerse sincronizados mediante migraciones.

Gemini recibe el audio y su contenido. La ausencia de archivos o nombres en el prompt no garantiza anonimato. No envíes información personal ni confidencial al nivel gratuito. La demo debe utilizarse en las regiones permitidas por Gemini; los términos pueden requerir modalidad de pago para determinadas regiones. El checkbox informa y limita el uso esperado, pero no verifica por sí solo edad o ubicación.

La compatibilidad de modelos y su cuota gratuita dependen de la cuenta y pueden cambiar. No se activa facturación ni se configura un proveedor de pago automáticamente. Si el servicio no está disponible, el ejemplo público continúa funcionando. Supabase Free puede pausarse por inactividad.

El frontend usa CSS propio y controles nativos accesibles para esta primera versión, sin añadir Tailwind ni un sistema de componentes completo. Las decisiones están en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
