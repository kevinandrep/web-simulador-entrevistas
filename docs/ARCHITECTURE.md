# Decisiones de arquitectura

## Una aplicación, responsabilidades separadas

Next.js mantiene páginas y endpoints en un solo proyecto. Los componentes de servidor verifican la sesión antes de leer datos privados. El código de cliente solo gestiona interacción, audio y solicitudes autenticadas. Este diseño evita desplegar un servidor persistente de WebSockets: el audio conecta directamente a Gemini.

## Google y Supabase

Supabase Auth completa OAuth/OpenID Connect con Google y mantiene la sesión mediante sus utilidades SSR. La identidad de Google permite asociar cada práctica a un propietario. No se transmite nombre, email ni imagen a Gemini. RLS protege las lecturas y borrados; las reservas se ejecutan en funciones SQL con permisos acotados. Las escrituras administrativas ocurren después de verificar el propietario en el servidor.

## Cuotas en PostgreSQL

Los contadores no viven en memoria ni en localStorage. Una función transaccional bloquea el registro global del día y reserva el cupo por usuario: tres preparaciones personales y cinco globales en la configuración de pruebas. Así funcionan los límites entre pestañas y procesos de servidor. Borrar una práctica no reinicia el consumo. La preparación consume el cupo aunque falle la generación para impedir reintentos ilimitados. Un lease global de 330 segundos cubre la credencial de 300 segundos y el tiempo de emisión. `src/lib/limits.ts` centraliza la duración y los textos de la aplicación; una migración adicional actualiza las funciones SQL sin modificar migraciones ya aplicadas ni restablecer contadores.

## Voz y seguridad

El micrófono se solicita antes de emitir el token. AudioWorklet acumula muestras de PCM mono; Web Audio reproduce las respuestas. Una interrupción del proveedor vacía las fuentes de reproducción pendientes. Se libera el micrófono al finalizar o desmontar la sala. La clave de Gemini solo se utiliza en el servidor para crear un token de una conexión, con modelo y configuración restringidos.

La transcripción llega al servidor desde un navegador y no es una evidencia autenticada por el proveedor. Por eso el resultado es feedback de práctica para el propio usuario, no una certificación ni un mecanismo de selección laboral. Nunca debe reutilizarse como ranking de candidatos.

## Feedback verificable

Zod limita entradas y respuestas estructuradas. El servidor conserva únicamente citas que aparecen literalmente en intervenciones del candidato. Las citas inventadas se convierten en evidencia insuficiente. Esa comprobación evita una clase de error, pero no garantiza que la interpretación sea correcta. Se requieren revisión humana y ejemplos representativos para evaluar calidad.

## Diseño y dependencias

La interfaz utiliza una composición centrada en la conversación, tipografía legible y un ejemplo público completo. Se implementó CSS propio en lugar de añadir Tailwind/shadcn en esta versión: el entorno de implementación solo dispone de cachés parciales y no permite descargar dependencias. Los controles nativos reducen dependencias y mantienen formularios operables. Las fuentes tienen fallback local si Google Fonts no está disponible.

## Aprendizaje por módulos

1. Lee `domain.ts` para entender tipos, límites y evidencia.
2. Sigue una solicitud desde PracticeForm hasta `/api/practices` y la reserva SQL.
3. Sigue la emisión del token hasta LiveInterview y el AudioWorklet.
4. Sigue `/finish` para comprender el claim de feedback y la persistencia.
5. Revisa los tests de dominio y prueba los casos manuales antes de publicar.
