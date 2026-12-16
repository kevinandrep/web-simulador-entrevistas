# Estado de implementación y comprobaciones

## Implementado

Aplicación Next.js, ejemplo público sin IA, Google mediante Supabase Auth, preparación editable de competencias, entrevista de voz continua, controles de micrófono, transcripción, feedback cualitativo, historial y eliminación. Migración PostgreSQL con RLS, reservas diarias atómicas, lease global y procesamiento de feedback idempotente. Pruebas de dominio, recorridos públicos de Playwright y pruebas SQL de seguridad.

La interfaz utiliza CSS propio y controles nativos en esta versión. No se añadieron Tailwind ni shadcn. Se usa pnpm como gestor, de acuerdo con la preferencia del usuario. No se publicaron servicios ni se activó facturación.

## Comprobaciones ejecutadas en el entorno de implementación

- Ocho tests de dominio pasaron con Vitest 4.0.15. Cubren consentimiento, límites de entrada, evidencia atribuida al candidato, citas inexistentes, tamaño de transcripción y mensajes de cuota.
- Se renderizaron estáticamente los componentes reales de inicio, ejemplo y privacidad y se comprobaron sus respuestas HTML. Esta comprobación no equivale a ejecutar la aplicación Next.js completa ni verifica hidratación o diseño visual en un navegador.
- Revisión independiente de autenticación, RLS, cuotas y finalización. Se corrigieron la validación de RPC directa, la sobrescritura concurrente de transcripciones, la lectura del body antes del límite y la recuperación visual de una entrevista recargada.
- TypeScript se ejecutó inicialmente y quedó bloqueado por los SDK ausentes. Después de que el usuario instaló las dependencias con pnpm, se volvió a ejecutar `pnpm typecheck` y terminó correctamente, incluyendo los tipos de Supabase y Gemini.
- El build de Next.js se intentó y falló al crear un subproceso con `spawn EPERM`.
- Se intentó iniciar el navegador de Playwright: el navegador esperado por la versión instalada no estaba disponible y el lanzamiento del Edge existente fue bloqueado con `spawn EPERM`. No se verificaron capturas, interacción, accesibilidad ni disposición móvil en un navegador real.

El entorno bloqueó las descargas de paquetes. Para ejecutar las comprobaciones de dominio se extrajeron paquetes ya existentes en la caché a un directorio ignorado de verificación. Vitest utilizó una configuración temporal que transpila TypeScript sin esbuild y evita una detección opcional de unidades de red de Windows que también requería crear un subproceso. Estos ajustes no modifican el código de la aplicación ni su configuración normal de tests.

## Pendiente para ejecutar en un entorno con red

1. Conservar el `pnpm-lock.yaml` generado por la instalación del usuario. No se simularon paquetes de los SDK ausentes.
2. Completar `pnpm test`, `pnpm test:e2e` y `pnpm build` con la instalación completa en un entorno que permita sus subprocesos. `pnpm typecheck` ya terminó correctamente tras la instalación.
3. Configurar `.env.local`, Google y Supabase según `SETUP.md`; aplicar la migración en un proyecto aislado.
4. Ejecutar las pruebas SQL y comprobar con dos cuentas reales el aislamiento de prácticas.
5. Confirmar cuota gratuita y modelos de Gemini, el token temporal, interrupciones, transcripción y expiración efectiva. La voz real no se probó: no había credenciales.
6. Revisar visualmente escritorio y móvil, y completar los escenarios de `VALIDATION.md` antes de publicar.

La implementación de los conectores no constituye evidencia de que los servicios externos estén configurados o de que su uso gratuito esté disponible para una cuenta concreta.
