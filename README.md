# Bajo la piel

**Proyecto final Unidad 3 · Interfaces Gráficas**
Taller de Diseño de Interfaces · UAI · 2026/2
Autora: Antonia Aracena

Postulación al concurso **Chile Re-Descubre** (Congreso Futuro · ACHIPEC · CRTIC)

- **Demo en línea:** `https://<tu-usuario>.github.io/bajo-la-piel/`
- **Cápsula audiovisual (1 min):** `<link al video en YouTube / Drive>`
- **Ejercicios modulares:** `https://github.com/<tu-usuario>/ejercicios-unidad3`

---

## Tema elegido
**Anticonceptivo subdérmico**, uno de los 15 hitos de *Hecho en Chile. 50 ideas, descubrimientos e innovaciones*.

## Descripción conceptual
*Bajo la piel* es una pieza de divulgación interactiva que se controla con la mano, frente a la cámara y sin tocar nada. Cuenta cómo una idea probada en Chile a fines de los años 60 llegó a ser uno de los métodos anticonceptivos reversibles más eficaces del mundo. A fines de esa década, el médico Horacio Croxatto y su equipo probaron cápsulas de silicona bajo la piel que liberaban hormona en microcantidades.

El concepto visual es una **piel translúcida**: una superficie que respira, con capas de tejido. Bajo ella, la persona usuaria "manipula" el implante con gestos. Puede girarlo, liberar la hormona (partículas que atraviesan la pared de silicona), abrir el abanico de seis cápsulas del Norplant y ver cómo el sistema se simplificó de 6 cápsulas a 2 varillas y luego a 1. Se usa la mano porque el implante se pone justamente en el brazo: el cuerpo es la interfaz.

La paleta combina tonos piel con un **turquesa** que representa la hormona. El sonido es un drone sintetizado (Web Audio) que se abre al pellizcar, y cada cambio de capítulo tiene una nota propia.

### Estructura narrativa (7 capítulos)
| # | Capítulo | Interacción |
|---|---|---|
| 0 | Bajo la piel (intro) | ✋ mano abierta sostenida → avanzar |
| 1 | Una idea en microcantidades (fines de los 60, Croxatto) | mover la mano → girar la cápsula |
| 2 | Liberación lenta y constante (cómo funciona) | 🤏 pellizco → liberar hormona |
| 3 | Norplant: seis cápsulas | 🤏 pellizco → abrir el abanico |
| 4 | De seis a una (1983 Finlandia · 1988 Chile · 1990 EE.UU.) | 🤏 pellizco → 6 cápsulas / 2 varillas / 1 varilla |
| 5 | Años de protección, reversible | mover la mano a la derecha → avanzar los años |
| 6 | Ciencia hecha en Chile (créditos) | ✊ puño sostenido → retroceder |

## Instrucciones de uso / interacción
1. Abre la demo en **Chrome o Edge en un computador con cámara**. Tiene que ser por HTTPS (GitHub Pages ya lo es).
2. Presiona **"Comenzar con las manos"** y acepta el permiso de cámara.
3. Ponte a unos 50–80 cm de la cámara, con buena luz, y muestra **una mano**. En la esquina inferior derecha verás el esqueleto de tu mano.

| Gesto | Acción |
|---|---|
| ✋ **Mano abierta** sostenida (~1 s) | Capítulo siguiente (el anillo de arriba a la derecha muestra el progreso) |
| ✊ **Puño** sostenido (~1 s) | Capítulo anterior |
| 🤏 **Pellizco** (pulgar + índice) | Acción del capítulo: liberar hormona, abrir el abanico o cambiar de generación |
| Mover la mano | Gira la escena 3D; en el capítulo 5, avanza los años |

**Modo respaldo (sin cámara / para presentar):** "Comenzar con mouse / teclado".
`←` `→` cambian de capítulo · `Espacio` = pellizco · arrastrar = girar · `H` oculta las ayudas en pantalla (útil para grabar).

**Privacidad:** la detección de la mano se hace en el navegador. No se graba ni se envía ninguna imagen.

## Tecnologías empleadas
- **MediaPipe Tasks Vision 0.10.14** (`HandLandmarker`): detección de 21 puntos de la mano en tiempo real, en modo VIDEO con aceleración por GPU (si falla, usa la CPU).
- **Three.js r160**: escena 3D con capas de piel deformadas por vértices, cápsulas (`CapsuleGeometry` + `MeshPhysicalMaterial`) y un sistema de 2.400 partículas con blending aditivo.
- **Web Audio API**: sonido 100% sintetizado (osciladores, LFO y filtro pasa-bajos controlado por el gesto).
- HTML + CSS + JavaScript (ES Modules), sin build. Se despliega directo en **GitHub Pages**.

### Clasificación de gestos (`main.js` → `detectarMano`)
- **Dedo extendido:** la distancia punta–muñeca es mayor que la distancia articulación–muñeca × 1,08.
- **Pellizco:** la distancia pulgar–índice, normalizada por el tamaño de la mano (muñeca → base del dedo medio), es menor que 0,30. Para soltar tiene que superar 0,45 (histéresis), así no parpadea.
- **Mano abierta** = 4 dedos extendidos · **Puño** = 0 dedos extendidos. Ambos deben sostenerse 900 ms para evitar activaciones accidentales.

## Estructura del repositorio
```
bajo-la-piel/
├── index.html      # estructura, HUD y pantalla de inicio
├── style.css       # estilos
├── main.js         # escena Three.js, MediaPipe, gestos, narrativa y audio
├── GUION_VIDEO.md  # guion de la cápsula audiovisual de 1 minuto
└── README.md
```
