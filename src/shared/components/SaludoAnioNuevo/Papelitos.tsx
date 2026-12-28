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

export function Papelitos() {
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
