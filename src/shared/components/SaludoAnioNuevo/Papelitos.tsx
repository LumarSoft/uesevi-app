"use client";

import { useEffect } from "react";

// Dónde cae cada papelito: arriba y a los costados, sin tapar el texto del medio ni la X.
const PAPELITOS = [
  { x: 24, y: 22, giro: -20 },
  { x: 58, y: 44, giro: 35 },
  { x: 20, y: 68, giro: 60 },
  { x: 90, y: 16, giro: 12 },
  { x: 126, y: 28, giro: -40 },
  { x: 164, y: 14, giro: 25 },
  { x: 200, y: 28, giro: 70 },
  { x: 236, y: 16, giro: -15 },
  { x: 264, y: 44, giro: 40 },
  { x: 270, y: 18, giro: -55 },
  { x: 302, y: 70, giro: 15 },
];
const COLORES = ["fill-primary", "fill-amber-400", "fill-rose-400", "fill-sky-400"];

// El color de la app, ámbar, rosa y celeste, como los papelitos de arriba. La librería sólo acepta hexadecimales.
const COLORES_ANIMACION = ["#3b82f6", "#fbbf24", "#fb7185", "#38bdf8"];

/**
 * La animación: un cañón de cada lado, dos disparos. La librería la dibuja en su propio canvas, por encima del
 * diálogo y sin tapar los clics. Se descarga sólo cuando aparece el saludo y respeta "reducir movimiento".
 */
function useAnimacionConfeti(): void {
  useEffect(() => {
    let desmontado = false;
    let frenar: (() => void) | undefined;

    import("canvas-confetti")
      .then(({ default: confetti }) => {
        if (desmontado) return;
        const disparar = () => {
          const disparo = {
            spread: 65,
            // Menos y más lentos en un celular: no se van de la pantalla y el texto se puede leer.
            particleCount: window.innerWidth < 640 ? 35 : 70,
            startVelocity: Math.min(65, 25 + window.innerWidth / 30),
            colors: COLORES_ANIMACION,
            zIndex: 1000,
            disableForReducedMotion: true,
          };
          void confetti({ ...disparo, angle: 60, origin: { x: 0, y: 0.75 } });
          void confetti({ ...disparo, angle: 120, origin: { x: 1, y: 0.75 } });
        };
        disparar();
        const segundo = setTimeout(disparar, 700);
        frenar = () => {
          clearTimeout(segundo);
          confetti.reset();
        };
      })
      // Si no se pudo descargar, el saludo está completo igual.
      .catch(() => undefined);

    return () => {
      desmontado = true;
      frenar?.();
    };
  }, []);
}

export function Papelitos() {
  useAnimacionConfeti();

  return (
    <svg
      aria-hidden
      viewBox="0 0 320 96"
      preserveAspectRatio="xMidYMin slice"
      className="pointer-events-none absolute inset-x-0 top-0 h-24 w-full"
    >
      {PAPELITOS.map((papelito, i) => (
        <rect
          key={papelito.x}
          x={papelito.x - 5}
          y={papelito.y - 2.5}
          width={10}
          height={5}
          rx={1.5}
          transform={`rotate(${papelito.giro} ${papelito.x} ${papelito.y})`}
          className={COLORES[i % COLORES.length]}
        />
      ))}
    </svg>
  );
}
