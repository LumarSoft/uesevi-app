"use client";

import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { fetchData, postData, updateData } from "@/services/mysql/functions";
import { userStore } from "@/shared/stores/userStore";
import {
  ProposalResponse,
  InterestPreview,
} from "@/shared/types/PaymentsPanel";
import {
  controlarFechaPago,
  formatCurrency,
  mesLargo,
  totalDelPago,
} from "../helpers";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  idCompany: number;
  year: number;
  month: number;
  onSaved: () => void;
}

export default function ConfirmarPago({
  open,
  onOpenChange,
  idCompany,
  year,
  month,
  onSaved,
}: Props) {
  const [proposal, setProposal] = useState<ProposalResponse | null>(null);
  const [fas, setFas] = useState("");
  const [solidario, setSolidario] = useState("");
  const [sindical, setSindical] = useState("");
  const [fechaPago, setFechaPago] = useState("");
  const [intereses, setIntereses] = useState("");
  const [aplicaInteres, setAplicaInteres] = useState(true);
  const [observaciones, setObservaciones] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  // Mientras se calcula el interés no se puede guardar: el total que se ve
  // todavía no es el que quedaría registrado.
  const [calculando, setCalculando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Último cálculo pedido: si después se cambia la fecha o se escribe el interés
  // a mano, se descarta la respuesta que llegue tarde.
  const calculoRef = useRef(0);

  // Normaliza la fecha que llega del backend (ISO / datetime) al formato que
  // espera <input type="date">. Sin esto el input queda vacío y se pierde.
  const aInputDate = (v: string | null | undefined) =>
    v ? String(v).slice(0, 10) : "";

  const controlar = (fecha: string) =>
    // "sv-SE" da AAAA-MM-DD en hora local (toISOString adelanta un día a la noche).
    controlarFechaPago(fecha, month, year, new Date().toLocaleDateString("sv-SE"));
  const controlFecha = controlar(fechaPago);

  // Pide el interés automático para una fecha. Al abrir sólo se usa si el período
  // todavía no tiene nada guardado en el Panel: antes se recalculaba siempre, y un
  // interés acordado a mano se reemplazaba solo y "Guardar cambios" lo pisaba.
  const recalcularInteres = (ddjjId: number | null | undefined, fecha: string) => {
    const calculo = ++calculoRef.current;
    setError(null);
    // Mientras se escribe el año pasan fechas como "0202-12-01": no se calculan.
    if (!fecha || !ddjjId || controlar(fecha).error) {
      setCalculando(false);
      return;
    }
    setCalculando(true);
    // Vacío mientras se calcula: si se guarda antes de la respuesta, o si falla, no
    // se manda un interés de otra fecha y lo calcula la API.
    setIntereses("");
    const fd = new FormData();
    fd.append("declaracion_jurada_id", String(ddjjId));
    fd.append("fecha_pago", fecha);
    postData("payments-panel/interest/preview", fd)
      .then((res) => {
        if (calculo !== calculoRef.current) return;
        const data: InterestPreview = res?.data;
        setCalculando(false);
        if (data) setIntereses(String(data.interes));
        else {
          setError(
            "No se pudo mostrar el interés. Si guardás igual, el sistema lo calcula y lo suma al total."
          );
        }
      })
      .catch((e) => {
        console.error("Error preview interés:", e);
        if (calculo === calculoRef.current) setCalculando(false);
      });
  };

  // Cargar el estado actual del período: propuesta desde la DDJJ vigente MÁS lo
  // que ya se haya guardado en el panel (fecha, intereses, observaciones), para
  // poder CORREGIR en vez de reescribir desde cero.
  useEffect(() => {
    if (!open) return;
    setError(null);
    setLoading(true);
    setCalculando(false);
    calculoRef.current++;
    fetchData(`payments-panel/proposal/${idCompany}/${year}/${month}`)
      .then((res) => {
        const p: ProposalResponse = res?.data;
        setProposal(p ?? null);
        setFas(p ? String(p.fas) : "");
        setSolidario(p ? String(p.solidario) : "");
        setSindical(p ? String(p.sindical) : "");
        // Ya guardado en el panel: se muestra tal cual, también si es 0 (vacío
        // haría que la API lo volviera a calcular al guardar).
        const guardado = p?.pagos_panel_id != null;
        const fecha = aInputDate(p?.fecha_pago);
        setIntereses(p && (guardado || p.intereses) ? String(p.intereses) : "");
        setFechaPago(fecha);
        if (p && !guardado && p.aplica_interes) {
          recalcularInteres(p.declaracion_jurada_id, fecha);
        }
        setObservaciones(p?.observaciones ?? "");
        // Default: las pendientes (a completar) calculan interés; las ya
        // pagadas no, para no modificarles el importe que ya cobraron.
        setAplicaInteres(p ? p.aplica_interes : true);
      })
      .catch((e) => setError(e?.message || "Error al cargar la propuesta"))
      .finally(() => setLoading(false));
  }, [open, idCompany, year, month]);

  const cambiarFecha = (fecha: string) => {
    setFechaPago(fecha);
    setError(null);
    if (aplicaInteres) recalcularInteres(proposal?.declaracion_jurada_id, fecha);
  };

  // Destildado => la declaración no lleva interés: el importe queda en 0 y el
  // campo, bloqueado. Es lo que hace falta para completar declaraciones viejas
  // ya cobradas sin inflarles el importe.
  const cambiarAplicaInteres = (aplica: boolean) => {
    setAplicaInteres(aplica);
    if (aplica) {
      recalcularInteres(proposal?.declaracion_jurada_id, fechaPago);
    } else {
      calculoRef.current++;
      setCalculando(false);
      setError(null);
      setIntereses("0");
    }
  };

  const total = totalDelPago(
    proposal,
    {
      fas: Number(fas) || 0,
      solidario: Number(solidario) || 0,
      sindical: Number(sindical) || 0,
    },
    Number(intereses) || 0
  );

  const sinDdjj = proposal?.estado === "Sin DDJJ" || !proposal?.declaracion_jurada_id;
  // Ya confirmado: el diálogo pasa a modo edición (se puede corregir la fecha
  // sin desconfirmar el pago).
  const yaPagado = proposal?.estado === "Pagado";

  const handleSave = async (confirmar: boolean) => {
    if (!proposal?.declaracion_jurada_id) return;
    if (controlFecha.error) {
      setError(`No se guardó. ${controlFecha.error}`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const usuarioId = userStore.getState().user?.id ?? "";
      const fd = new FormData();
      fd.append("declaracion_jurada_id", String(proposal.declaracion_jurada_id));
      fd.append("fecha_pago", fechaPago);
      fd.append("aplica_interes", aplicaInteres ? "1" : "0");
      fd.append("importe_fas", fas);
      fd.append("importe_solidario", solidario);
      fd.append("importe_sindical", sindical);
      if (intereses !== "") fd.append("importe_intereses", intereses);
      fd.append("observaciones", observaciones);
      if (usuarioId !== "") fd.append("usuario_carga", String(usuarioId));

      // PUT /payments-panel/payment (endpoint sin :id; updateData deja la URL intacta).
      const res = await updateData("payments-panel/payment", 0 as any, fd);
      if (res && res.ok === false) {
        throw new Error(res.message || "Error al guardar el pago");
      }

      if (confirmar) {
        const ppId = res?.data?.id;
        if (ppId) {
          await postData(`payments-panel/payment/${ppId}/confirm`, new FormData());
        }
      }
      onSaved();
      onOpenChange(false);
    } catch (e: any) {
      setError(e?.message || "Error al guardar el pago");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {yaPagado ? "Editar pago" : "Confirmar pago"} — {mesLargo(month)}{" "}
            {year}
          </DialogTitle>
          <DialogDescription>
            {proposal?.declaracion_jurada_id
              ? yaPagado
                ? `Pago ya confirmado (DDJJ #${proposal.declaracion_jurada_id}). Los cambios no lo desconfirman.`
                : `Propuesto automáticamente desde DDJJ #${proposal.declaracion_jurada_id}`
              : "Sin DDJJ presentada para el período."}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <p className="py-6 text-center text-muted-foreground">Cargando…</p>
        ) : sinDdjj ? (
          <p className="py-6 text-center text-muted-foreground">
            No hay una declaración jurada presentada para este mes, por lo que no
            se puede proponer un importe automáticamente.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {(proposal?.cobro_eliminada ?? 0) > 0 && (
              <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 sm:col-span-3">
                Este mes ya tiene un cobro de{" "}
                {formatCurrency(proposal?.cobro_eliminada)} de una declaración
                eliminada. Si es el mismo pago, primero desmarcalo en el
                historial para no contarlo dos veces.
              </p>
            )}
            <div>
              <Label>Importe FAS</Label>
              <Input
                type="number"
                value={fas}
                onChange={(e) => setFas(e.target.value)}
              />
            </div>
            <div>
              <Label>Importe Ap. Solidario</Label>
              <Input
                type="number"
                value={solidario}
                onChange={(e) => setSolidario(e.target.value)}
              />
            </div>
            <div>
              <Label>Importe Cuota Sindical</Label>
              <Input
                type="number"
                value={sindical}
                onChange={(e) => setSindical(e.target.value)}
              />
            </div>
            <div>
              <Label>Fecha de pago real</Label>
              <Input
                type="date"
                value={fechaPago}
                onChange={(e) => cambiarFecha(e.target.value)}
              />
            </div>
            <div>
              <Label>
                Intereses {aplicaInteres ? "(auto por fecha)" : "(no aplica)"}
              </Label>
              <Input
                type="number"
                value={intereses}
                disabled={!aplicaInteres}
                onChange={(e) => {
                  calculoRef.current++;
                  setCalculando(false);
                  setIntereses(e.target.value);
                }}
                className={
                  aplicaInteres
                    ? "border-amber-400 focus-visible:ring-amber-400"
                    : ""
                }
              />
            </div>
            {(controlFecha.error || controlFecha.aviso) && (
              // En la columna libre de la fila: debajo del campo cambiaba el alto del
              // diálogo, que está centrado, y se perdía el clic siguiente.
              <p
                className={`self-end text-xs ${
                  controlFecha.error ? "text-red-500" : "text-amber-700"
                }`}
              >
                {controlFecha.error ?? controlFecha.aviso}
              </p>
            )}
            <div className="sm:col-span-3">
              <div className="flex items-start gap-2 rounded-md border p-3">
                <Checkbox
                  id="aplica-interes"
                  checked={aplicaInteres}
                  onCheckedChange={(v) => cambiarAplicaInteres(v === true)}
                  className="mt-0.5"
                />
                <div className="space-y-1">
                  <Label
                    htmlFor="aplica-interes"
                    className="cursor-pointer font-medium"
                  >
                    Calcular interés por mora
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {aplicaInteres
                      ? "El interés se recalcula automáticamente al cambiar la fecha de pago."
                      : "Esta declaración no lleva interés: el importe queda en $0 y cambiar la fecha no lo modifica. Usalo para completar declaraciones viejas que ya se cobraron."}
                  </p>
                </div>
              </div>
            </div>
            <div>
              <Label>Total (incluye intereses)</Label>
              <Input
                value={calculando ? "Calculando…" : formatCurrency(total)}
                readOnly
                className="font-semibold"
              />
            </div>
            <div className="sm:col-span-3">
              <Label>Observaciones</Label>
              <Textarea
                placeholder="opcional (por ejemplo, motivo del ajuste manual)"
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
              />
            </div>
          </div>
        )}

        {error && <p className="text-sm text-red-500">{error}</p>}

        {!sinDdjj && !loading && (
          <DialogFooter className="gap-2">
            {yaPagado ? (
              // Ya está confirmado: sólo se guardan las correcciones.
              <Button disabled={saving || calculando} onClick={() => handleSave(false)}>
                {saving ? "Guardando…" : "Guardar cambios"}
              </Button>
            ) : (
              <>
                <Button
                  variant="outline"
                  disabled={saving || calculando}
                  onClick={() => handleSave(false)}
                >
                  Guardar ajuste
                </Button>
                <Button
                  disabled={saving || calculando || !fechaPago}
                  onClick={() => handleSave(true)}
                >
                  {saving ? "Guardando…" : "Confirmar pago"}
                </Button>
              </>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
