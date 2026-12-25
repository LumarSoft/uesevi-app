// Helpers del Panel de Pagos.
import type { DeudaOtroAnio } from "@/shared/types/PaymentsPanel";

interface FilaDeuda {
  meses_pendientes: number;
  meses_sin_ddjj?: number;
  deuda_otros_anios?: DeudaOtroAnio[];
}

/** Tiene DDJJ sin pagar, en el año que se muestra o vencidas en otro. */
export const tienePendientes = (fila: FilaDeuda): boolean =>
  fila.meses_pendientes > 0 ||
  (fila.deuda_otros_anios ?? []).some((d) => d.pendientes > 0);

/** Tiene meses vencidos sin presentar, en el año que se muestra o en otro. */
export const tieneSinDdjj = (fila: FilaDeuda): boolean =>
  (fila.meses_sin_ddjj ?? 0) > 0 ||
  (fila.deuda_otros_anios ?? []).some((d) => d.sin_ddjj > 0);

/**
 * "Al día" = sin DDJJ impagas Y sin meses vencidos sin presentar, en cualquier
 * año. Antes sólo miraba el año elegido: el 1 de enero todas pasaban a verde
 * aunque debieran meses del año anterior.
 */
export const estaAlDia = (fila: FilaDeuda): boolean =>
  !tienePendientes(fila) && !tieneSinDdjj(fila);

/** "Debe 2025 y 2026": años a elegir en el filtro para ver esa deuda. */
export const textoDeudaOtrosAnios = (deuda: DeudaOtroAnio[]): string =>
  `Debe ${deuda.map((d) => d.year).join(" y ")}`;

/** "2026: 3 sin pagar y 1 sin DDJJ", una línea por año. */
export const detalleDeudaOtrosAnios = (deuda: DeudaOtroAnio[]): string =>
  deuda
    .map(({ year, pendientes, sin_ddjj }) => {
      const partes = [
        pendientes > 0 ? `${pendientes} sin pagar` : null,
        sin_ddjj > 0 ? textoSinDdjj(sin_ddjj) : null,
      ].filter(Boolean);
      return `${year}: ${partes.join(" y ")}`;
    })
    .join("\n");

/**
 * Total del diálogo de pago. Una DDJJ vieja sin desglose (los tres aportes en 0)
 * se cobra por lo declarado más el interés, igual que en la grilla: sumando sólo
 * los aportes, el total mostraba nada más que el interés.
 */
export const totalDelPago = (
  propuesta: { fas: number; solidario: number; sindical: number; subtotal: number } | null,
  aportes: { fas: number; solidario: number; sindical: number },
  intereses: number
): number => {
  const suma = aportes.fas + aportes.solidario + aportes.sindical;
  const sinDesglose =
    !!propuesta &&
    propuesta.fas + propuesta.solidario + propuesta.sindical === 0;
  const base = suma === 0 && sinDesglose ? Number(propuesta.subtotal) || 0 : suma;
  return base + intereses;
};

export const textoSinDdjj = (cantidad: number): string =>
  `${cantidad} sin DDJJ`;

export const formatCurrency = (amount: number | null | undefined): string =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

export const MESES_CORTOS = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

export const MESES_LARGOS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

export const mesCorto = (mes: number) => MESES_CORTOS[mes - 1] ?? String(mes);
export const mesLargo = (mes: number) => MESES_LARGOS[mes - 1] ?? String(mes);

// Mes anterior (mes vencido). Enero (1) -> Diciembre (12).
export const mesAnterior = (mes: number) => (mes === 1 ? 12 : mes - 1);

// Etiqueta "mes vencido" para el select: "Julio (Junio)".
export const mesConVencido = (mes: number) =>
  `${mesLargo(mes)} (${mesLargo(mesAnterior(mes))})`;

// Fecha ISO -> dd/mm/aa
export const formatFecha = (fecha: string | null | undefined): string => {
  if (!fecha) return "—";
  const d = new Date(fecha);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
};

export const AÑOS_DISPONIBLES = (() => {
  const actual = new Date().getFullYear();
  const arr: number[] = [];
  for (let y = actual; y >= actual - 5; y--) arr.push(y);
  return arr;
})();
