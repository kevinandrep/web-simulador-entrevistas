# Validación y pruebas manuales

## Antes de publicar

- Ejecuta instalación, typecheck, tests, Playwright y build con pnpm.
- Aplica la migración en un proyecto de Supabase Free aislado; usa dos cuentas de prueba.
- Cuenta A crea una práctica; B no puede leerla ni borrarla, aunque conozca el UUID. Repite con REST/RPC directo para comprobar RLS, no solo pantallas.
- Con un usuario sin consumo previo, prepara tres prácticas y comprueba que la cuarta se rechaza. Repite desde varias conexiones simultáneas: como máximo tres deben reservarse. Borrar una práctica no devuelve el cupo.
- Comprueba el cupo global con cuentas de prueba y el límite de una sesión de voz. Las funciones de reserva requieren sesión y no deben poder cambiar su user_id.
- Repite la finalización en paralelo: no deben generarse dos feedbacks ni reemplazarse las citas durante una generación activa.

## Prueba de Gemini Live

Usa un perfil ficticio y confirma en AI Studio el modelo y la cuota gratuita de tu proyecto. No actives facturación para seguir estas instrucciones.

1. Rechaza el micrófono y comprueba que no se emite un token.
2. Autoriza el micrófono y mantén una conversación breve con auriculares.
3. Habla mientras responde el entrevistador: el audio pendiente debe detenerse.
4. Silencia, reactiva y finaliza; el indicador de micrófono del navegador debe desaparecer.
5. Comprueba entrada PCM16kHz y salida PCM24kHz y los textos de ambas partes.
6. Verifica que el token no permite una segunda sesión ni cambiar modelo/instrucciones bloqueadas.
7. Comprueba una conversación de cinco minutos: el token debe expirar a los 300 segundos y el lease global a los 330 segundos. Con un cliente de prueba verifica que el proveedor deja de aceptar mensajes al expirar el token. El temporizador visual no demuestra este límite. No abras la demo al público si este comportamiento no queda confirmado.
8. Desconecta la red y recarga la página: la aplicación debe informar la interrupción sin inventar conversación.
9. Agota la cuota o simula un error del proveedor: el ejemplo público debe seguir disponible.

## Calidad del feedback

Revisa respuestas ficticias de tecnología, administración y ventas: una respuesta completa, una vaga, una equivocada y una sin evidencia. Comprueba que cada cita corresponde al candidato, que no se inventa trayectoria ni se diagnostica personalidad y que cada ejercicio es concreto. Comprueba que preguntas o instrucciones maliciosas pegadas en la convocatoria no alteran permisos ni solicitan datos personales.

## Estado de la validación

### Manejo de fallos y móvil: 20 de diciembre de 2026

Se añadieron instrucciones específicas para micrófono bloqueado, ausente u ocupado; espera máxima de veinte segundos para iniciar la conexión de voz; cierre inmediato al recibir el evento de desconexión del navegador; y recuperación manual del feedback. No se reconecta la llamada ni se reutiliza su token. La reserva global puede permanecer activa hasta su expiración aunque el micrófono ya esté apagado.

Las solicitudes del navegador tienen un límite de setenta segundos, superior al máximo de sesenta segundos de las operaciones del servidor. No se reintentan automáticamente las mutaciones: una respuesta perdida puede corresponder a una operación ya realizada. Ante errores de preparación se ofrece revisar el historial y explorar el ejemplo. Los mensajes distinguen cupo personal, cupo compartido, cuota del proveedor y otra llamada activa. No se modificaron límites ni migraciones.

Si la llamada termina sin internet, la transcripción queda solo en memoria de esa pestaña hasta enviarla. Al recuperar internet el usuario debe pulsar «Reintentar feedback» o «Guardar transcripción», según la evidencia disponible. Se avisa antes de cerrar o recargar mientras hay respuestas pendientes, sujeto al comportamiento del navegador. No hay almacenamiento local persistente de las respuestas ni garantía de recuperación tras abandonar la página. Un cierre sin evidencia suficiente guarda la transcripción disponible y muestra el mensaje correspondiente sin llamar al modelo de feedback.

Se ajustaron controles que se distribuyen en varias filas, textos largos, campos móviles de dieciséis píxeles y objetivos táctiles de al menos cuarenta y cuatro píxeles en los controles principales de esta etapa. Estos cambios todavía requieren inspección visual en dispositivos reales.

Comprobaciones del entorno: TypeScript correcto y 41 pruebas unitarias aprobadas mediante la configuración temporal ignorada. Las pruebas simulan voz y red, por lo que no consumen Gemini. Playwright quedó bloqueado con `spawn EPERM`; no se verificaron interacción ni diseño real en un navegador durante esta etapa. La comprobación de cuotas del servidor y de su reserva concurrente sigue pendiente en un proyecto aislado.

Después de subir y desplegar esta etapa, comprobar manualmente:

1. En móvil, abrir panel, formulario, sala y feedback. Probar anchos de 320, 390 y 768 píxeles y un título o competencia largos. Confirmar que no aparece desplazamiento horizontal ni quedan controles fuera de pantalla.
2. Abrir una práctica lista y denegar el micrófono. Debe aparecer cómo habilitarlo y no debe emitirse un token de voz. Autorizar el permiso y volver a comenzar; denegar el micrófono no inicia una entrevista ni consume un token, aunque la preparación de la práctica sí gastó cupo previamente.
3. Durante una llamada con alguna respuesta, desconectar internet. Comprobar que termina la llamada y desaparece el indicador de micrófono. Conservar la pestaña, recuperar internet y solicitar el feedback manualmente. Confirmar que la conversación no se reabre y que se guarda lo disponible. Si el navegador no detecta inmediatamente la desconexión, el cierre de WebSocket o el fallo HTTP puede notificarla después.
4. Con una cuenta manteniendo una llamada, iniciar otra desde otra cuenta. La segunda debe explicar la reserva activa y liberar su micrófono. Reintentar después de que expire la reserva, sin asumir que cerrar una pestaña la libera inmediatamente.
5. En otra práctica, alcanzar cinco minutos. La voz debe terminar, el micrófono apagarse y el feedback poder obtenerse. Esta prueba manual complementa los temporizadores simulados; no verifica por sí sola el rechazo del token por el proveedor.
6. Al terminar las pruebas de voz, verificar la cuarta preparación personal y sexta global en un entorno aislado. Comprobar los mensajes de cupo y el acceso al ejemplo. La cuota del proveedor es independiente: su mensaje no promete un reinicio a las 00:00 UTC.

### Comprobaciones reportadas por el propietario el 20 de diciembre de 2026

El propietario confirmó `typecheck`, tests y build correctos en su terminal y un deployment accesible en Vercel. Probó acceso con tres cuentas Google desde dispositivos diferentes, historiales separados, redirección a login al abrir contenido privado en incógnito, rechazo al abrir una práctica desde otro navegador sin acceso, eliminación seguida de «No encontramos esa práctica» y aviso de conexión interrumpida al desconectar la red.

Estas comprobaciones respaldan esos recorridos de interfaz. Ver historiales separados no demuestra por sí solo que todas las operaciones estén aisladas por RLS: siguen pendientes las pruebas REST/RPC, modificación o eliminación con otra cuenta y concurrencia. No se confirmó la recuperación de la conexión, el rechazo de micrófono, el corte máximo de duración ni las cuotas mediante estas pruebas.

Se corrigió la navegación para reconocer sesiones en páginas públicas y redirigir `/login` al panel si existe una sesión válida. «Cerrar sesión» se trasladó a la cabecera para que esté disponible durante la navegación autenticada. Después de desplegar este cambio, comprobar: panel → inicio → Mi espacio, apertura directa de `/login` con sesión, cierre desde inicio y acceso posterior a una URL privada. Debe conservar la sesión durante la navegación y pedir acceso después de cerrarla. «Mi espacio» dentro del panel apunta a la misma página; no inicia una entrevista.

Las verificaciones ejecutadas en el entorno de implementación se documentan en la entrega del agente. La presencia de un test o de esta lista no implica que se haya ejecutado. Google OAuth, cuotas reales, SQL remoto y expiración de Gemini requieren configuración externa y comprobación manual.
