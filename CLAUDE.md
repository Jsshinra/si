# Videos para TikTok / Reels

- Con cada video terminado, entregar también la descripción lista para copiar (texto + pregunta para comentarios + hashtags).
- Formato: vertical 1080x1920, 30 fps, hecho con Remotion. Textos dentro de la zona segura (y entre 220 y 1480).
- La voz la graba el usuario en ElevenLabs: armar primero el video sin voz y pasarle el guion; después sincronizar con el MP3 que mande.
- Cada video guarda sus tiempos en un JSON (`src/*-tiempos.json`) compartido entre la animación y el script de música.
- Después de renderizar con voz, medir el volumen y llevarlo a unos -14 LUFS (`ffmpeg -af loudnorm=I=-14:TP=-1:LRA=9 -c:v copy`).

## Serie "películas y series explicadas" — estilo Fábula (`src/fabula/`), el actual

Referencia del usuario: YouTube Short uQnCcY6RA4A (animación 2D plana tipo muñequito).
- Personajes `Muneco`: cabeza blanca grande, cuerpo chico con ropa de color, brazos y piernas como líneas negras, contorno negro grueso. Ojos de punto y cejas gruesas: la emoción se cuenta con las cejas.
- Fondos planos, sin texturas: apagados en interiores, más vivos afuera.
- Edición rápida: un plano nuevo cada 1,5-3 s y zooms de golpe (`golpe: true` en la toma) para remarcar caras.
- Subtítulos palabra por palabra (`Subtitulos`): Montserrat Black blanca con borde negro, la palabra actual en amarillo, en el tercio de abajo. Tiempos en `src/*-palabras.json` (`scripts/palabras.py`: `estimar` sin voz, `stt` con la voz).
- Música lo-fi con piano + whoosh en cada corte + golpe en cada zoom.

Estructura de cada video (70-85 s con voz):
1. Gancho en segunda persona: "Imaginate que…" (sin nombrar la obra).
2. Las reglas del mundo, numeradas (1, 2, 3).
3. La trampa: qué sale mal cuando la gente juega con esas reglas.
4. La lección en una frase.
5. Recién al final: "Esto es <TÍTULO>" + pregunta binaria para comentar.
- Solo la premisa, sin finales ni spoilers. Personajes y escenarios propios, nada de imágenes ni música de la obra.

El estilo anterior "Tinta" (`src/tinta/`, papel y acuarela) queda disponible pero ya no es el principal.
