export interface DebtorCompany {
  empresa_id: number;
  nombre: string;
  cuit: string;
  periodos: number; // declaraciones vencidas sin pagar
  total_deuda: number; // sin interés por mora
}
