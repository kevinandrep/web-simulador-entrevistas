# Recursos visuales de Ensayo

## Banner

`public/portfolio/ensayo-banner.png` es una ilustración promocional generada con la herramienta integrada `imagegen`. Su tamaño es 1672 × 941 píxeles, aproximadamente 16:9. Está diseñada como miniatura de proyecto para el portafolio y portada del README. No es una captura literal de la aplicación. No contiene cuentas reales, datos privados ni una entrevista del usuario.

`public/portfolio/ensayo-banner.webp` conserva las dimensiones y el contenido con una codificación más pequeña, de 83 654 bytes. Es la versión recomendada para la imagen de la tarjeta en tu portafolio. El original PNG permanece disponible.

Prompt utilizado:

```text
Create a polished landscape 16:9 portfolio project cover image for a real Spanish interview practice web application named 'ensayo.'. This is a promotional banner, not a literal screenshot. Editorial, quiet, credible software design. Deep ink navy background (#0c1422), soft powder blue accents (#9abbff), pale ivory typography. Main left text in an elegant high contrast serif: 'ensayo.' Below it, exact Spanish line 'Tu próxima entrevista empieza aquí.' Smaller secondary line 'Entrevistas por voz con IA'. On the right, show a beautifully designed floating interview panel in a light theme, with a small blue circular audio waveform icon, concentric subtle listening rings, a thin row of vertical audio waveform bars, the title 'Tu sala de práctica' and timer '05:00'. Beside or slightly behind it, a smaller dark feedback panel with a simple checkmark and the words 'Feedback para mejorar'. UI panels should feel grounded in an actual web application: modest rounded corners, restrained hairline borders, elegant typography. Keep the composition legible at thumbnail size with generous breathing room and a strong memorable main wordmark. Add a small unobtrusive creator credit '@kevinandrep' in the bottom left. No people, no stock photography, no robots, no neon purple, no futuristic HUD, no code, no claims about hiring probability. High quality product presentation with subtle depth and crisp text. Full bleed, no external frame or watermark.
```

## Capturas reales

Ejecuta `pnpm dev` y, en otra terminal, `pnpm portfolio:capture`. Si falta Chromium, ejecuta `pnpm exec playwright install chromium` y repite. El script abre un contexto limpio, recorre páginas públicas y bloquea solicitudes de prácticas o Gemini. No requiere login ni utiliza entrevistas privadas.

Las imágenes se guardan en `public/portfolio`: `inicio-claro.png`, `inicio-oscuro.png`, `ejemplo-claro.png`, `ejemplo-oscuro.png`, `feedback-claro.png`, `inicio-movil-oscuro.png` y `footer-movil-oscuro.png`. El informe temporal queda en `.cache/portfolio-capture-report.json`. Las comprobaciones incluyen persistencia del tema, crédito y desbordamiento horizontal en anchos de 320, 390 y 768 píxeles.

El indicador de desarrollo de Next.js se oculta únicamente al tomar las capturas. El contenido de la aplicación y los datos del ejemplo no se alteran. Las capturas no requieren que el banner generado forme parte de la interfaz.

El script requiere la aplicación actual funcionando en `http://localhost:3000`. Puedes establecer `PORTFOLIO_BASE_URL` si usas otra dirección. No lo apuntes a un deployment anterior al selector de temas. Las capturas existentes con esos nombres se reemplazan para actualizar el portafolio.
