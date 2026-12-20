# Despliegue de pruebas en Vercel

Esta versión permite usar las entrevistas a cualquier cuenta de Google que complete el acceso. No hay lista de correos invitados. El ejemplo y las páginas informativas son públicos. El historial permanece aislado por usuario mediante las comprobaciones del servidor y RLS.

## 1. Comprobar antes de subir

La migración `202612190001_testing_limits.sql` ya fue ejecutada por el propietario y se probó una conversación de aproximadamente cuatro minutos y medio. Esto confirma el recorrido normal; no demuestra aún el aislamiento entre dos cuentas ni el rechazo de una cuarta preparación.

En tu terminal:

```sh
pnpm verify:env
pnpm typecheck
pnpm test
pnpm build
```

`verify:env` comprueba que las variables estén presentes y tengan el formato esperado. No imprime claves ni consume cuota Gemini. El build de Vercel ejecutará una comprobación adicional que rechaza `APP_ORIGIN` apuntando a localhost.

Revisa los cambios con `git diff` y `git status`. Guarda y sube el código al repositorio conectado:

```sh
git add .
git diff --cached --stat
git commit -m "feat: prepara demo para pruebas en Vercel"
git push origin main
```

Antes del commit comprueba que `.env.local`, `.cache`, `node_modules` y `.vercel` no estén preparados. `.env.example` y `pnpm-lock.yaml` sí pertenecen al repositorio. Si la rama actual no es `main`, adapta el último comando a la rama que decidas desplegar.

## 2. Importar el repositorio

1. En Vercel selecciona **Add New → Project** e importa `kevinandrep/web-simulador-entrevistas`.
2. Usa el plan Hobby y el framework Next.js. La raíz del proyecto es `.`.
3. `package.json` fija Node.js 24 y pnpm 11.8.0. `vercel.json` establece la instalación con lockfile congelado y el build con comprobaciones de entorno, tipos y tests.
4. Usa un único dominio estable para estas pruebas, por ejemplo el dominio `*.vercel.app` asignado a tu proyecto. El nombre de ese dominio es el que indique Vercel: no está reservado por este documento.
5. Configura las variables siguientes en el entorno de despliegue que utilizarás. Para una demo sencilla puedes usar el dominio principal del proyecto de pruebas, aunque Vercel lo etiquete como Production. Esa etiqueta no convierte la demo en un servicio comercial ni garantiza que sea privada.

## 3. Variables en Vercel

| Variable                               | Valor que debes configurar                                                                |
| -------------------------------------- | ----------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | La URL del mismo proyecto Supabase de pruebas.                                            |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | La clave pública de ese proyecto.                                                         |
| `SUPABASE_SERVICE_ROLE_KEY`            | La clave privada del servidor que ya usas localmente.                                     |
| `GEMINI_API_KEY`                       | Tu clave del proyecto Gemini gratuito.                                                    |
| `GEMINI_LIVE_MODEL`                    | El identificador de modelo que ya funcionó en tu prueba local.                            |
| `GEMINI_TEXT_MODEL`                    | El identificador de modelo que ya funcionó para preparación y feedback.                   |
| `APP_ORIGIN`                           | `https://DOMINIO-ASIGNADO-POR-VERCEL`, sin `/auth/callback`, sin rutas y sin barra final. |
| `ENABLE_EXPERIMENTAL_COREPACK`         | `1`, para que Vercel use el pnpm fijado en `packageManager`.                              |

Conserva `APP_ORIGIN=http://localhost:3000` en tu `.env.local`. El valor HTTPS corresponde solamente al entorno Vercel. Nunca marques las claves privadas con el prefijo `NEXT_PUBLIC_`.

Si todavía no conoces el dominio al importar el repositorio, crea el proyecto y consulta su sección **Settings → Domains**. Completa `APP_ORIGIN` con ese dominio exacto y vuelve a desplegar. Un primer build sin esa configuración puede fallar deliberadamente en `verify:deploy`; no es necesario desactivar la comprobación.

Cambiar variables requiere un nuevo deployment. Las claves públicas de Next.js se incorporan durante el build. No pongas secretos en `vercel.json`, en GitHub ni en conversaciones.

## 4. Retornos de autenticación

En Supabase → **Authentication → URL Configuration**:

- **Site URL:** el dominio estable HTTPS de Vercel.
- **Redirect URLs:** añade `https://DOMINIO-ASIGNADO-POR-VERCEL/auth/callback`.
- Conserva `http://localhost:3000/auth/callback` para seguir desarrollando localmente.

En Google Auth Platform → **Clients → tu cliente web**:

- Añade el dominio HTTPS de Vercel en **Authorized JavaScript origins**.
- Conserva el callback Supabase existente en **Authorized redirect URIs**: `https://REFERENCIA-DEL-PROYECTO.supabase.co/auth/v1/callback`. No lo sustituyas por el callback de Next.js: son dos saltos distintos.
- La audiencia debe ser **External**, no Internal ni Personal. Nuestro login solicita únicamente `openid`, `email` y `profile`. Google documenta una excepción a la lista de test users para estos permisos básicos; no añadas permisos de Gmail, Drive ni otras APIs.

Para evitar confusiones utiliza siempre el dominio configurado en `APP_ORIGIN`. Si abres el login desde un alias o Preview distinto, la aplicación te llevará primero al dominio canónico antes de iniciar Google y crear la cookie PKCE. Sus solicitudes de modificación desde otros orígenes se rechazan. Si quieres un Preview independiente, configura su origen exacto y autoriza su callback en Supabase para ese entorno.

Referencias: [Supabase Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [Google App Audience](https://support.google.com/cloud/answer/15549945?hl=en), [Vercel environment variables](https://vercel.com/docs/environment-variables), [Vercel package managers y Corepack](https://vercel.com/docs/package-managers).

## 5. Primera comprobación publicada

Primero comprueba tú el deployment; después comparte el enlace:

- El build termina con estado Ready y la portada y `/example` cargan sin iniciar sesión.
- El login Google vuelve al panel HTTPS de Vercel, nunca a localhost.
- Una práctica ficticia prepara preguntas, acepta interrupciones y genera feedback.
- Al terminar, el navegador libera el micrófono y la práctica aparece en el historial.
- Otra cuenta de Google inicia sesión y ve únicamente sus prácticas. Intentar abrir el UUID de la primera cuenta debe mostrar que no se encuentra, sin exponer datos ajenos.
- Comprueba eliminación y, con las pruebas SQL en un proyecto aislado, rechazo de la cuarta preparación personal y sexta global.
- En Vercel Logs revisa errores de solicitudes; no registres tokens, textos de entrevistas ni claves para depurar.

La voz viaja directamente desde el navegador a Gemini mediante un token temporal. Las funciones del servidor solo preparan, emiten el token y generan feedback; disponen de hasta 60 segundos para cada operación. No hay una función Vercel ejecutándose durante los cinco minutos de conversación.

## 6. Condiciones de la beta y recuperación

Indica a tus colegas que es una demo para adultos y situaciones ficticias. Evita experiencias identificables, datos personales e información de empresas en la modalidad gratuita. Mantén los proyectos sin facturación de pago. Los límites son tres preparaciones por usuario al día UTC, cinco globales, una conexión simultánea y hasta cinco minutos por token.

Una URL pública acepta visitantes externos y puede agotar el cupo global aunque solo compartas el enlace con conocidos. Si habilitas Vercel Authentication en un deployment, los visitantes podrían necesitar permisos de Vercel adicionales: esa protección es independiente del login Google de la aplicación. No se ha habilitado una protección de pago.

Si aparece un problema, deja de compartir el enlace, revisa el deployment y vuelve a la versión anterior desde Vercel. Si no hay cuota de IA, el ejemplo público sigue disponible. Desactivar Google en Supabase impide nuevos accesos, pero no revoca por sí solo todas las sesiones ya existentes; un control más estricto requiere cerrar esas sesiones o retirar temporalmente el deployment.
