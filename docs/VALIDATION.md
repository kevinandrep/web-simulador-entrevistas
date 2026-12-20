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

Las verificaciones ejecutadas en el entorno de implementación se documentan en la entrega del agente. La presencia de un test o de esta lista no implica que se haya ejecutado. Google OAuth, cuotas reales, SQL remoto y expiración de Gemini requieren configuración externa y comprobación manual.
