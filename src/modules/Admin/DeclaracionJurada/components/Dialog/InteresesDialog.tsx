import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateData } from "@/services/mysql/functions";
import { IDeclaracion } from "@/shared/types/Querys/IDeclaracion";
import React, { useState } from "react";
import { toast } from "react-toastify";

const InteresesDialog = ({ declaracion }: { declaracion: IDeclaracion }) => {
  const [newDate, setNewDate] = useState("");

  const subtotal = parseFloat(declaracion.subtotal ?? "0");
  const interest = parseFloat(declaracion.interes ?? "0");
  const total = subtotal + interest;

  const handleSave = async () => {
    const formData = new FormData();
    formData.append("fecha", newDate);

    try {
      const result = await updateData(
        "statements/:id/date-payment",
        declaracion.id,
        formData
      );

      if (!result.ok) {
        toast.error(result.message || "No se pudo actualizar la fecha de pago");
        return;
      }

      const interes = result.data?.interes;
      toast.success(
        interes == null
          ? "Fecha de pago actualizada"
          : `Fecha de pago actualizada. Intereses: ${Number(
              interes
            ).toLocaleString("es-AR", { style: "currency", currency: "ARS" })}`
      );
    } catch (error) {
      console.error("Error al actualizar la fecha de pago:", error);
      toast.error("No se pudo actualizar la fecha de pago");
    }
  };

  return (
    <Dialog onOpenChange={(abierto) => abierto && setNewDate("")}>
      <DialogTrigger asChild>
        <Button>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="lucide lucide-chart-no-axes-combined"
          >
            <path d="M12 16v5" />
            <path d="M16 14v7" />
            <path d="M20 10v11" />
            <path d="m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15" />
            <path d="M4 18v3" />
            <path d="M8 14v7" />
          </svg>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-center text-2xl">
            Calcular intereses
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-col">
          <Label>
            Empresa
            <Input disabled value={declaracion.nombre_empresa} />
          </Label>
          <Label>
            Mes y año
            <Input
              disabled
              value={`${declaracion.mes} - ${declaracion.year}`}
            />
          </Label>
          <Label>
            Vencimiento
            <Input
              disabled
              value={
                declaracion.vencimiento
                  ? `${String(
                      new Date(declaracion.vencimiento).getDate()
                    ).padStart(2, "0")}/` +
                    `${String(
                      new Date(declaracion.vencimiento).getMonth() + 1
                    ).padStart(2, "0")}/` +
                    `${new Date(declaracion.vencimiento).getFullYear()}`
                  : ""
              }
            />
          </Label>

          <Label>
            Fecha de pago
            <Input disabled value={declaracion.fecha_pago ?? ""} />
          </Label>
          <Label>
            Subtotal
            <Input disabled value={declaracion.subtotal ?? ""} />
          </Label>
          <Label>
            Intereses
            <Input disabled value={declaracion.interes ?? ""} />
          </Label>
          <Label>
            Total
            <Input disabled value={total.toFixed(2)} />
          </Label>
        </div>
        <div>
          <h4>Nueva fecha de pago</h4>
          <Input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
          />
          <p className="mt-1 text-xs text-muted-foreground">
            El interés se cuenta desde el vencimiento original del período (último
            día del mes siguiente), aunque se haya prorrogado.
          </p>
        </div>
        <DialogFooter className="w-full">
          <DialogClose asChild>
            <Button className="w-full" variant={"destructive"}>
              Cerrar
            </Button>
          </DialogClose>
          <DialogClose asChild>
            <Button className="w-full" onClick={handleSave} disabled={!newDate}>
              Guardar
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default InteresesDialog;
