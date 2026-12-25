/**
 * Período que se declara hoy: el mes anterior al de `hoy`.
 *
 * Se arma con el día 1. Restarle un mes a la fecha de hoy falla los días que el
 * mes anterior no tiene: el 31/12 "menos un mes" es 31/11, que JavaScript
 * convierte en 1/12, y se ofrecía cargar diciembre en lugar de noviembre.
 */
export const periodoAnterior = (
  hoy: Date = new Date()
): { month: number; year: number } => {
  const anterior = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
  return { month: anterior.getMonth() + 1, year: anterior.getFullYear() };
};
