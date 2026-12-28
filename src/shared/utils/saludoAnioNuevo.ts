// Saludo de año nuevo en los paneles (admin y empresa): lógica pura (sin
// imports en tiempo de ejecución), la prueba test/saludoAnioNuevo.test.mjs.

/** Por navegador: quien lo cierra no lo vuelve a ver. */
export const CLAVE_SALUDO = "uesevi-saludo-2027";

/** Se apaga solo: primer instante del 11 de enero de 2027 en Argentina. */
export const FIN_SALUDO = Date.parse("2027-01-11T00:00:00-03:00");

interface Almacen {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
}

/**
 * ¿Hay que mostrarlo? Si el navegador no deja leer el almacenamiento se toma
 * como visto: mejor no mostrarlo que mostrarlo en cada carga.
 */
export function saludoPendiente(
  almacen: Almacen | null | undefined,
  ahora: number
): boolean {
  if (!almacen || ahora >= FIN_SALUDO) return false;
  try {
    return almacen.getItem(CLAVE_SALUDO) !== "visto";
  } catch {
    return false;
  }
}

export function marcarSaludoVisto(almacen: Almacen | null | undefined): void {
  try {
    almacen?.setItem(CLAVE_SALUDO, "visto");
  } catch {
    // Sin almacenamiento no hay forma de recordarlo; no es grave.
  }
}
