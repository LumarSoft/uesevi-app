// Contratos TypeScript del Panel de Pagos de Empresas.
// Alineados con los endpoints /payments-panel del backend.
// Ver docs/Uesevi_Evolutivo_Panel_de_Pagos_PLAN_TECNICO.md (Secciones 3 y 4).

export type EstadoMes = "Pagado" | "Pendiente" | "Sin DDJJ" | "Sin movimiento";

/** Vista de montos del panel. */
export type PanelMode = "periodo" | "caja";

/** Un período (mes de DDJJ) que compone una celda en vista caja. */
export interface CajaPeriodo {
  mes: number; // mes de la declaración que se cobró
  monto: number;
  fecha_pago: string | null;
}

/** Desglose por concepto usado en tarjetas y celdas. */
export interface Desglose {
  fas: number;
  solidario: number;
  sindical: number;
  total: number;
}

/** Una celda de mes dentro de la grilla multi-mes. */
export interface MesCelda {
  mes: number; // 1-12
  monto: number;
  fecha_pago: string | null; // ISO / editable manual
  estado: EstadoMes;
  declaracion_jurada_id: number | null;
  // Desglose para el colapsable por celda.
  fas: number;
  solidario: number;
  sindical: number;
  intereses: number;
  /** false => este período no recalcula interés por mora. */
  aplica_interes: boolean;
  /** Solo vista caja: qué períodos (meses de DDJJ) componen el monto del mes. */
  periodos?: CajaPeriodo[];
  /** Cobrado de una DDJJ de este mes que después se eliminó. */
  cobro_eliminada?: number;
}

/** Deuda de una empresa en un año distinto del que muestra el panel. */
export interface DeudaOtroAnio {
  year: number;
  pendientes: number; // DDJJ vencidas sin pagar
  sin_ddjj: number; // períodos vencidos sin presentar
}

/** Una fila (empresa) de la grilla principal. */
export interface GridRow {
  empresa_id: number;
  nombre: string;
  cuit: string;
  estado_empresa: "Activo" | "Inactivo" | "Pendiente";
  meses: MesCelda[];
  total_anio: number;
  meses_pendientes: number; // DDJJ presentadas sin pagar: N => "+N"
  // Períodos vencidos sin ninguna DDJJ (desde que la empresa empezó a
  // declarar). "Al día" sólo si este y meses_pendientes son 0. Opcional: una
  // API anterior no lo manda y se toma como 0.
  meses_sin_ddjj?: number;
  // Lo que debe de otros años (vacío si nada): el panel muestra uno por vez y
  // sin esto en enero todas quedaban "Al día". Opcional, como el anterior.
  deuda_otros_anios?: DeudaOtroAnio[];
}

/** GET /payments-panel/summary — tarjetas de resumen (doble total). */
export interface SummaryResponse {
  cobrado_mes: Desglose; // período cobrado (mes vencido = mes seleccionado - 1)
  acumulado_anio: Desglose; // fijo, acumulado del año
  empresas_pendientes: { pendientes: number; total: number }; // "X de Y"
  // Mes rotulado en "Cobrado del mes": mes vencido en período, mes literal en caja.
  periodo?: { mes: number; year: number };
  mode?: PanelMode;
}

/** Fila del historial en el detalle de empresa. */
export interface HistorialRow {
  mes: number;
  importe_total: number;
  fas: number;
  solidario: number;
  sindical: number;
  intereses: number;
  fecha_pago: string | null;
  estado: EstadoMes;
  declaracion_jurada_id: number | null;
  /** false => este período no recalcula interés por mora. */
  aplica_interes: boolean;
  /** id en pagos_panel; null si todavía no se guardó nada para el período. */
  pagos_panel_id: number | null;
  observaciones: string | null;
  /** true => cobro cuya declaración se eliminó: no hay DDJJ para abrir ni editar. */
  ddjj_eliminada?: boolean;
  /** false => no suma en los totales por período: el mes ya cuenta otro cobro. */
  suma_en_periodo?: boolean;
}

/** GET /payments-panel/company/:idCompany — detalle. */
export interface CompanyDetailResponse {
  header: {
    nombre: string;
    cuit: string;
    total_pagado_anio: number;
    totales: { fas: number; solidario: number; sindical: number; intereses: number };
    meses_pendientes: number;
    meses_sin_ddjj?: number;
    deuda_otros_anios?: DeudaOtroAnio[];
  };
  historial: HistorialRow[];
}

/** GET /payments-panel/proposal/... — datos para confirmar pago. */
export interface ProposalResponse {
  declaracion_jurada_id: number | null;
  fas: number;
  solidario: number;
  sindical: number;
  subtotal: number;
  estado: EstadoMes;
  // Estado ya cargado en el panel, para PRECARGAR el diálogo y poder corregir.
  fecha_pago: string | null;
  intereses: number;
  aplica_interes: boolean;
  observaciones: string | null;
  pagos_panel_id: number | null;
  /** Cobrado de una DDJJ de este mes que después se eliminó. */
  cobro_eliminada?: number;
}

/** POST /payments-panel/interest/preview. */
export interface InterestPreview {
  diasAtraso: number;
  interes: number;
  importe: number;
}

/** Fila del modal de gestión de empresas (activar/desactivar). */
export interface CompanyManagementRow {
  id: number;
  nombre: string;
  cuit: string;
  estado: "Activo" | "Inactivo" | "Pendiente";
  adeudadas: number; // declaraciones adeudadas en los últimos 12 meses
}

/** Payload de PUT /payments-panel/payment (upsert override). */
export interface UpsertPaymentPayload {
  declaracion_jurada_id: number;
  fecha_pago: string;
  /** 1 = recalcular interés por mora al cambiar la fecha; 0 = no tocarlo. */
  aplica_interes?: 0 | 1;
  importe_fas?: number;
  importe_solidario?: number;
  importe_sindical?: number;
  importe_intereses?: number;
  observaciones?: string;
  usuario_carga: number;
}
