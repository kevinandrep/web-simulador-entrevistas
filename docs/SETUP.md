# Configuración de servicios

La entrevista de ejemplo funciona sin credenciales. Las prácticas reales requieren Supabase y una clave Gemini con acceso gratuito a los modelos configurados. No pegues claves privadas en el chat ni las subas a GitHub.

## Supabase y Google

1. Crea un proyecto Supabase Free. Copia su URL y su publishable key en `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dentro de `.env.local`.
2. Copia la clave `service_role` en `SUPABASE_SERVICE_ROLE_KEY`. Esta clave solo puede utilizarse en código del servidor; nunca debe tener prefijo `NEXT_PUBLIC_`.
3. En un proyecto nuevo ejecuta las migraciones `supabase/migrations/202612150001_initial.sql` y `supabase/migrations/202612190001_testing_limits.sql`, en ese orden, desde SQL Editor o mediante Supabase CLI. La primera crea tablas, políticas y funciones; la segunda activa tres prácticas diarias de cinco minutos por usuario. Si ya aplicaste la primera, ejecuta solamente la segunda. No borra entrevistas ni reinicia contadores. No la apliques durante una conversación activa.
4. En Google Cloud crea un cliente OAuth para aplicación web. Configura la pantalla de consentimiento y añade las cuentas de prueba mientras la aplicación esté en modo de pruebas.
5. Registra como redirect URI autorizado la URL que muestra Supabase en Authentication → Providers → Google: normalmente `https://<project-ref>.supabase.co/auth/v1/callback`.
6. Activa el proveedor Google en Supabase e introduce allí el client ID y el client secret de Google. No hacen falta estas credenciales en el navegador de la aplicación.
7. En Supabase Authentication → URL Configuration establece Site URL y permite `http://localhost:3000/auth/callback` para desarrollo. Para una publicación autorizada añade exclusivamente el dominio definitivo y su `/auth/callback`; evita comodines amplios.
8. Prueba Google con dos cuentas distintas: cada cuenta debe poder consultar solamente sus propias prácticas. El callback de la aplicación siempre termina en `/dashboard` y no acepta destinos externos.

Los scopes necesarios son `openid`, `email` y `profile`. La identidad de Google pertenece al sistema de autenticación y no debe incorporarse a los prompts enviados a Gemini.

## Gemini y origen de la aplicación

1. Crea una clave en Google AI Studio para un proyecto que permanezca en modalidad gratuita y sin una cuenta de facturación de pago asociada. Comprueba en tu cuenta el acceso y la cuota de los modelos antes de abrir la demo a terceros.
2. Configura `GEMINI_API_KEY` únicamente en el servidor. Usa `GEMINI_LIVE_MODEL` para el modelo Live y `GEMINI_TEXT_MODEL` para preparación y feedback. Los valores iniciales están en `.env.example`; la disponibilidad puede variar y debe verificarse.
3. Configura `APP_ORIGIN=http://localhost:3000` en desarrollo. En un despliegue autorizado establece el origen HTTPS exacto, sin barra final. Los endpoints rechazan mutaciones cuyo encabezado Origin no coincida con este valor.
4. Ejecuta una entrevista breve con contenido ficticio. Comprueba interrupciones y vencimiento del token según `VALIDATION.md`. No uses nombres, contactos ni información confidencial en la demo gratuita.
5. Si el modelo o la cuota no están disponibles, detén las pruebas reales y utiliza `/example`. La aplicación no activa una modalidad de pago como fallback.

## Contratos de persistencia

Los módulos en `src/lib/supabase` separan cliente del navegador, cliente de servidor asociado a la sesión y cliente administrativo. El proxy de Next.js debe llamar a `updateSession(request)` para renovar las cookies. Todo endpoint privado debe verificar el usuario mediante `auth.getUser()`; la presencia de cookies no basta.

Las tablas de consumo y el lease global no son accesibles desde el navegador. La tabla `practices` permite seleccionar y eliminar registros propios que no estén activos; las mutaciones del flujo se realizan desde endpoints del servidor tras verificar propietario y estado.

Las funciones expuestas a usuarios autenticados validan también sus parámetros en SQL: no dependen de que la petición haya pasado por Zod o por Next.js. En particular, las competencias deben ser cadenas de dos a sesenta caracteres; se rechazan objetos anidados y cargas JSON desproporcionadas.

- `reserve_practice(p_job_text, p_level, p_skills)` se invoca con el cliente asociado al usuario. Devuelve un UUID. Reserva simultáneamente la práctica y el consumo diario: tres por usuario y cinco globales. La reserva se conserva incluso si se elimina una práctica o falla la llamada a Gemini, para impedir reintentos ilimitados. `level` admite `basic`, `intermediate` o `advanced`; `skills` es un array JSON de uno a ocho elementos y el texto tiene entre 40 y 6.000 caracteres.
- El backend guarda `plan` usando el cliente administrativo. La práctica permanece `draft` hasta que el usuario confirma los criterios. `confirm_practice(p_practice_id)` se invoca con el cliente asociado al usuario, exige un plan previamente almacenado y cambia a `ready`, solo desde `draft`. Si se editan criterios, el backend valida y guarda primero el nuevo plan y después ejecuta la confirmación.
- `reserve_live(p_practice_id)` se invoca con el cliente asociado al usuario. Comprueba propietario y estado `ready`; bloquea la emisión repetida de tokens y cambia el estado a `live`. Solo admite un lease global, con vencimiento de 330 segundos para un token de 300 segundos. El token del proveedor debe caducar antes de ese vencimiento. No se permite nueva emisión sobre una práctica iniciada.
- `release_live(p_practice_id)` marca la práctica como `interrupted`; conserva el lease hasta su vencimiento. La desconexión informada por el navegador no prueba que un token haya dejado de funcionar.
- `begin_finish(p_practice_id, p_user_id, p_transcript)` es exclusiva del cliente administrativo. El endpoint comprueba primero el propietario. Devuelve `true` si obtiene el procesamiento y `false` si ya existe un feedback completado. Guarda la primera transcripción; los reintentos conservan esa evidencia. Impide ejecuciones concurrentes durante 90 segundos y admite como máximo dos intentos. Después del procesamiento el backend guarda feedback y marca `feedback_status='completed', status='completed'`; ante error, `feedback_status='failed'`.

El día de consumo se calcula en UTC. Los contadores sobreviven a la eliminación individual de prácticas y son independientes del historial. Las funciones devuelven códigos explícitos como `USER_QUOTA_EXHAUSTED`, `GLOBAL_QUOTA_EXHAUSTED`, `LIVE_BUSY`, `FEEDBACK_BUSY` y `FEEDBACK_LIMIT`; el backend debe traducirlos a mensajes apropiados sin mostrar errores internos.

## Verificación antes de publicar

- Aplicar la migración en un proyecto de pruebas y comprobar las políticas con dos usuarios reales.
- Intentar crear cuatro prácticas simultáneas con un usuario sin consumo previo: solo tres deben reservarse, sujeto al cupo global de cinco.
- Intentar una sexta reserva global el mismo día: debe rechazarse.
- Verificar que las llamadas anónimas a las funciones no tienen acceso y que el navegador no puede escribir directamente prácticas o contadores.
- Verificar que el token Gemini caduca dentro del lease; el límite de tiempo de la interfaz por sí solo no es una protección contra abuso.
- Mantener los servicios en sus modalidades gratuitas y revisar sus cuotas actuales. Supabase Free puede pausar un proyecto por inactividad.

Esta configuración no se aplica automáticamente durante el desarrollo local. Las pruebas sin credenciales usan datos simulados y no demuestran que Google, Supabase remoto o Gemini estén correctamente configurados.

## Prueba SQL de seguridad

`supabase/tests/security.sql` contiene una prueba transaccional para un proyecto Supabase **aislado**, después de aplicar la migración. Debe ejecutarse con una conexión administrativa que permita insertar usuarios ficticios en `auth.users` y cambiar a los roles `authenticated` y `anon`.

En PowerShell, después de configurar la variable de entorno con la conexión del proyecto de pruebas:

```powershell
psql $env:SUPABASE_TEST_DATABASE_URL -v ON_ERROR_STOP=1 -f supabase/tests/security.sql
```

El script comprueba aislamiento de propietarios, eliminación propia y ajena, permisos anónimos, validación directa de RPC, cuota diaria que sobrevive a borrar una práctica, límite global, confirmación y prevención de reinicios. Usa `BEGIN` y `ROLLBACK` para retirar todos los usuarios, prácticas y contadores creados. Se niega a comenzar si ya existen reservas de hoy o un lease activo. Si una herramienta mantiene abierta la sesión tras un error, ejecuta `ROLLBACK` antes de continuar.

Estas pruebas son secuenciales y requieren ambas migraciones. La exclusión de reservas simultáneas debe comprobarse además desde conexiones independientes: varias reservas del mismo usuario nunca deben superar tres diarias, y dos reservas de voz de usuarios distintos solo deben permitir una conexión. La prueba SQL no valida Google OAuth, el audio del navegador ni el vencimiento real del token Gemini.

La creación del script no implica que haya sido ejecutado; requiere una base de datos de pruebas y credenciales administrativas que no forman parte del repositorio.
