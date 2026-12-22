![Ensayo: tu próxima entrevista empieza aquí](public/portfolio/ensayo-banner.webp)

# Ensayo · Simulador de entrevistas por voz

Practica cómo explicar tus ideas antes de una entrevista. Ensayo transforma los requisitos públicos de un puesto y tus competencias seleccionadas en una conversación por voz en español. Al terminar, recibes feedback cualitativo con evidencia de tus respuestas y ejercicios concretos para mejorar.

[Abrir la demo](https://web-simulador-entrevistas.vercel.app) · [Explorar un ejemplo sin registro](https://web-simulador-entrevistas.vercel.app/example) · [Autor: @kevinandrep](https://github.com/kevinandrep)

## Qué puedes hacer

- Acceder con Google mediante Supabase Auth.
- Preparar una entrevista a partir de una convocatoria pública y hasta ocho competencias, con tres niveles de dificultad.
- Conversar por voz hasta cinco minutos, interrumpir al entrevistador y silenciar el micrófono.
- Recibir observaciones, citas verificadas de tus respuestas y ejercicios, sin una puntuación de probabilidad de contratación.
- Consultar transcripciones, revisar el historial y eliminar prácticas.
- Cambiar entre tema claro y oscuro. Se toma la preferencia del dispositivo al entrar y se conserva la selección manual.
- Recuperar el envío del feedback después de una desconexión mientras mantengas abierta la pestaña con las respuestas pendientes.
- Explorar un ejemplo completo sin cuenta, micrófono ni llamadas de IA.

## Tecnologías

| Capa                      | Tecnologías                                                  |
| ------------------------- | ------------------------------------------------------------ |
| Aplicación                | Next.js 16, React 19 y TypeScript                            |
| Interfaz                  | CSS con variables de tema y Lucide                           |
| Autenticación y datos     | Supabase Auth, Google OAuth/OIDC y PostgreSQL con RLS        |
| IA y voz                  | Gemini API, Gemini Live, WebSocket, Web Audio y AudioWorklet |
| Validación y pruebas      | Zod, Vitest y Playwright                                     |
| Herramientas y despliegue | pnpm, GitHub y Vercel                                        |

## Capturas de la aplicación

| Inicio · Tema claro                                                   | Inicio · Tema oscuro                                                    |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| ![Portada de Ensayo en tema claro](public/portfolio/inicio-claro.png) | ![Portada de Ensayo en tema oscuro](public/portfolio/inicio-oscuro.png) |

| Conversación y feedback · Tema claro                                            | Conversación y feedback · Tema oscuro                                             |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| ![Ejemplo público y feedback en tema claro](public/portfolio/ejemplo-claro.png) | ![Ejemplo público y feedback en tema oscuro](public/portfolio/ejemplo-oscuro.png) |

<details>
<summary>Ver móvil y feedback completo</summary>

<img src="public/portfolio/inicio-movil-oscuro.png" alt="Inicio de Ensayo en un móvil de 390 píxeles" width="260" />
<img src="public/portfolio/footer-movil-oscuro.png" alt="Footer en móvil con el crédito a @kevinandrep" width="260" />

![Feedback completo del ejemplo público](public/portfolio/feedback-claro.png)

</details>

Las imágenes muestran páginas reales de la aplicación y un ejemplo escrito previamente. No contienen entrevistas privadas ni resultados generados para una persona real.

## Recursos para portafolio

El [banner WebP](public/portfolio/ensayo-banner.webp) está listo para utilizarse como miniatura de proyecto: mide 1672 × 941 píxeles y pesa aproximadamente 84 KB. También se incluye [la versión PNG](public/portfolio/ensayo-banner.png). Es una ilustración promocional generada con IA, no una captura literal, con proporción aproximada 16:9.

Para obtener siete capturas reales de la portada, el ejemplo, el feedback y la vista móvil, inicia `pnpm dev` y ejecuta en otra terminal:

```sh
pnpm exec playwright install chromium
pnpm portfolio:capture
```

El script guarda las imágenes en `public/portfolio/`, verifica la persistencia del tema y comprueba desbordamientos en varios anchos móviles. Solo recorre páginas públicas y bloquea solicitudes de prácticas y Gemini. Consulta [los recursos visuales y su procedencia](docs/PORTFOLIO-ASSETS.md).

## Desarrollo

Requiere Node.js 24.x y pnpm 11.8.0, fijados en `package.json`.

```sh
pnpm install
pnpm dev
```

Abre http://localhost:3000. Sin credenciales puedes recorrer inicio, login, privacidad y `/example`: este último contiene una conversación y feedback escritos previamente, sin llamadas de IA ni micrófono. Las pantallas privadas requieren iniciar sesión con Google y configurar Supabase.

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

Los tests públicos de Playwright no consumen cuota de IA. La comprobación de voz real y las pruebas de RLS necesitan credenciales y se describen en [docs/VALIDATION.md](docs/VALIDATION.md). Los tests de navegador no demuestran la calidad del feedback ni sustituyen la evaluación con ejemplos revisados.

El propietario completó typecheck, tests y build, desplegó en Vercel y probó el acceso con tres cuentas Google desde diferentes dispositivos. La navegación de sesión, el acceso privado y la eliminación también se probaron manualmente. Las comprobaciones directas de RLS, concurrencia y límites del proveedor siguen documentadas como pendientes. Consulta [el estado y alcance de las verificaciones](docs/IMPLEMENTATION-STATUS.md).

## Qué hace cada parte

- `src/app`: rutas, páginas y endpoints del servidor.
- `src/components`: formularios, sala de voz e interfaz.
- `src/lib`: reglas de entrada, evidencia, acceso a Supabase y Gemini.
- `public/audio`: AudioWorklet que transforma el micrófono a PCM sin reproducirlo localmente.
- `supabase/migrations`: esquema, aislamiento y reservas atómicas de cuota.

El navegador transmite audio directamente a Gemini con un token temporal restringido. Next.js prepara la entrevista, emite ese token y genera el feedback. PostgreSQL conserva la configuración, transcripción textual, resultado y contadores de uso. Las grabaciones no se almacenan en la aplicación.

## Límites conocidos

Tres preparaciones diarias por usuario, cinco globales al día UTC, una sesión de voz simultánea y 300 segundos por token. Estos límites de pruebas permiten hasta 15 minutos de audio al día por usuario y hasta 25 minutos globales. El cupo se consume al preparar la entrevista, también si falla el proveedor; así se evita multiplicar llamadas con reintentos. Los tokens emitidos no pueden revocarse inmediatamente desde el navegador; el lease se conserva hasta su expiración. La expiración efectiva del proveedor debe verificarse antes de abrir la demo a terceros.

Para una instalación nueva aplica las migraciones en orden, siguiendo [la configuración](docs/SETUP.md). La configuración compartida del frontend y del token está en `src/lib/limits.ts`; los valores de SQL se mantienen mediante migraciones.

Gemini recibe el audio y su contenido. La ausencia de archivos o nombres en el prompt no garantiza anonimato. No envíes información personal ni confidencial al nivel gratuito. La demo debe utilizarse en las regiones permitidas por Gemini; los términos pueden requerir modalidad de pago para determinadas regiones. El checkbox informa y limita el uso esperado, pero no verifica por sí solo edad o ubicación.

La compatibilidad de modelos y su cuota gratuita dependen de la cuenta y pueden cambiar. No se activa facturación ni se configura un proveedor de pago automáticamente. Si el servicio no está disponible, el ejemplo público continúa funcionando. Supabase Free puede pausarse por inactividad.

El frontend usa CSS propio y controles nativos accesibles para esta primera versión, sin añadir Tailwind ni un sistema de componentes completo. Las decisiones están en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
