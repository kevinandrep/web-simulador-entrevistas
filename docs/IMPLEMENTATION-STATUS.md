# Estado de implementación y comprobaciones

## Presentación y temas: 21 de diciembre de 2026

Se preparó el README con demo, funciones, stack y galería; un banner promocional generado con `imagegen` en PNG y WebP; y un script reproducible de capturas de páginas públicas, sin cuenta ni llamadas de IA. Los recursos, dimensiones y prompt se documentan en `PORTFOLIO-ASSETS.md`. Las imágenes de la galería son capturas reales tomadas por el propietario mediante `pnpm portfolio:capture`.

Se añadió un selector de tema claro/oscuro con preferencia inicial del dispositivo y selección manual en localStorage. El script de arranque aplica el tema antes de pintar y funciona aunque el navegador bloquee el almacenamiento. Los colores de pantallas y estados se centralizaron en variables CSS. El footer compartido acredita a `@kevinandrep` con icono de GitHub y enlace a su perfil.

TypeScript y 47 pruebas unitarias terminaron correctamente. Se comprobaron dieciséis combinaciones de contraste de texto y fondo, ocho por tema, con relaciones superiores a 4,5:1; esto no constituye una auditoría completa de accesibilidad. El build compiló y su fase posterior quedó bloqueada aquí con `spawn EPERM`. Chromium también fue bloqueado por el entorno. El propietario ejecutó el script local y generó las siete imágenes. El informe final, verificado desde el workspace, registra cero errores de JavaScript, cero solicitudes de IA y ningún desbordamiento en inicio, ejemplo, login y privacidad a 320, 390 y 768 píxeles en ambos temas. El script también comprobó persistencia tras recargar y el enlace de crédito. El informe temporal `.cache/portfolio-capture-report.json` permanece fuera de Git; no sustituye las pruebas con cuentas reales ni verifica las pantallas privadas. No se modificaron cuotas, migraciones ni servicios externos.

## Mejoras de experiencia: 20 de diciembre de 2026

Se implementaron mensajes recuperables de micrófono y solicitudes, cierre de llamadas al perder conexión, un límite de veinte segundos para completar la conexión y recuperación manual del feedback desde la misma pestaña. Se mantienen cuotas, modelos, esquema y token de un solo uso. Se ajustaron controles y textos para pantallas pequeñas. Los escenarios y límites de recuperación están documentados en `VALIDATION.md`.

TypeScript y 41 pruebas unitarias pasaron. Las pruebas usan la configuración temporal ignorada para evitar los subprocesos restringidos de este entorno; no llaman a Gemini. El build compiló correctamente, pero su fase posterior de TypeScript quedó bloqueada con `spawn EPERM`. Playwright también se intentó y quedó bloqueado por ese error. El build completo, el diseño móvil y los escenarios de voz reales siguen pendientes de comprobación fuera de este entorno. Esta etapa todavía no fue publicada desde este entorno.

## Estado actual para Vercel: 19 de diciembre de 2026

Esta sección actualiza los pendientes y resultados históricos descritos más abajo.

La demo admite cualquier cuenta de Google que pueda autorizar la aplicación; no hay una lista de correos invitados. Conserva tres preparaciones por usuario al día UTC, cinco globales y una conversación simultánea de hasta cinco minutos. El propietario confirmó que aplicó la migración adicional y completó una conversación de aproximadamente cuatro minutos y medio. Es evidencia del recorrido normal reportada por el propietario, no una comprobación independiente del aislamiento o de los rechazos por cuota.

La preparación para Vercel incluye Node.js 24, pnpm 11.8.0, instalación con lockfile congelado y comprobaciones de entorno, tipos y tests antes del build. Se configuraron hasta 60 segundos para las operaciones de IA del servidor; el audio usa una conexión directa del navegador a Gemini. El login redirige al origen canónico antes de iniciar PKCE para mantener las cookies en el mismo dominio del callback.

Resultados comprobados durante esta preparación:

- `pnpm typecheck` y `pnpm verify:env` terminaron correctamente. La validación de entorno no imprime claves ni realiza llamadas a Gemini; comprueba presencia y formato, no facturación, cuotas ni validez remota.
- La instalación offline con lockfile congelado y sin scripts terminó correctamente.
- Pasaron 24 pruebas con Vitest: ocho de dominio, tres de tiempo y micrófono, una de restricciones del token, seis del origen canónico y seis de configuración de despliegue. Las llamadas Gemini están simuladas y no consumieron cuota real.
- Las pruebas usaron una configuración temporal ignorada para evitar los subprocesos bloqueados por este entorno. La configuración normal del proyecto se conserva.
- El build compiló el código, pero la fase posterior de TypeScript fue bloqueada con `spawn EPERM`. El build de producción sigue pendiente de completarse en la terminal del propietario o en Vercel.
- No se ejecutaron pruebas SQL remotas, pruebas de navegador ni comprobaciones con dos cuentas durante esta preparación.

Queda completar `pnpm test` y `pnpm build` sin estas restricciones, seguir `DEPLOYMENT.md`, verificar el callback HTTPS y probar aislamiento con dos cuentas. La configuración local de Google, Supabase y Gemini ya fue completada por el propietario; los pendientes históricos que afirmaban que faltaban credenciales quedan sustituidos por esta actualización. No se creó un deployment externo ni se activó facturación durante este trabajo.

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

## Ampliación de límites para pruebas: 19 de diciembre de 2026

Se cambió la configuración a tres preparaciones diarias por usuario y hasta cinco minutos de voz por práctica. Se mantienen cinco preparaciones globales al día y una conversación simultánea. Frontend, temporizador, instrucciones y token usan `src/lib/limits.ts`; la nueva migración `202612190001_testing_limits.sql` actualiza la cuota personal y extiende el lease global a 330 segundos. No elimina entrevistas ni reinicia el consumo anterior.

`pnpm typecheck` terminó correctamente. Pasaron doce pruebas con Vitest: ocho de dominio, una de restricciones del token y tres de tiempo/cierre de micrófono. Las llamadas Gemini de la prueba del token están simuladas; no se consumió cuota real. El comando normal `pnpm test` quedó bloqueado por `spawn EPERM` al cargar esbuild. Para ejecutar la suite se utilizó una configuración temporal ignorada: loader nativo, transformación con TypeScript, threads y `preserveSymlinks`, evitando los subprocesos opcionales que bloquea el entorno. No se modificó la configuración normal del proyecto para esa restricción local.

Las pruebas SQL se actualizaron para permitir las tres primeras reservas personales, rechazar la cuarta, conservar consumo tras borrar una práctica, respetar cinco globales y mantener el lease de 330 segundos. No se ejecutaron contra una base de datos remota. La migración adicional debe aplicarse en el SQL Editor de Supabase antes de probar los nuevos límites; la modificación local de archivos no cambia el proyecto alojado.
