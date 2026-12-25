import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Users,
  UserCheck,
  Calendar,
  ClipboardCheck,
  Clock,
  CreditCard,
  AlertCircle,
} from "lucide-react";
import { IInfoDeclaracion } from "@/shared/types/Querys/IInfoDeclaracion";
import { NombreEmpresa } from "@/shared/components/NombreEmpresa";
import {
  situacionVencimiento,
  textoVencimiento,
} from "@/shared/utils/vencimientoDeclaracion";

export const Info = ({ statement }: { statement: IInfoDeclaracion }) => {
  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const situacion = situacionVencimiento(statement);
  const textoSituacion = textoVencimiento(situacion);

  const calculateAfiliados = () => {
    let afiliados = 0;
    statement.empleados.forEach((empleado) => {
      if (empleado.afiliado === "Sí") {
        afiliados++;
      }
    });
    return afiliados;
  };

  return (
    <Card className="w-full">
      <CardHeader className="bg-slate-100 text-black py-4 mb-4 rounded-sm">
        <CardTitle className="text-center text-2xl font-bold">
          <NombreEmpresa
            nombre={statement.nombre_empresa}
            eliminada={statement.empresa_eliminada}
          />
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-gray-500" />
              <span className="font-medium">Empleados:</span>
              <span>{statement.empleados.length}</span>
            </div>

            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-gray-500" />
              <span className="font-medium">Afiliados:</span>
              <span>{calculateAfiliados()}</span>
            </div>

            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-gray-500" />
              <span className="font-medium">Fecha:</span>
              <span>
                {statement.mes}/{statement.year}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-gray-500" />
              <span className="font-medium">Rectificada:</span>
              <span>{statement.rectificada}</span>
            </div>

            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-gray-500" />
              <span className="font-medium">Vencimiento:</span>
              <span className="flex">
                {formatDate(statement.vencimiento)}
                {situacion.tipo === "aprobada" ? (
                  <span className="ml-2 text-green-500 font-medium">
                    ✓ Aprobado
                  </span>
                ) : situacion.tipo === "pagada_a_tiempo" ? (
                  <span className="ml-2 text-green-500 font-medium">
                    ✓ Pagada a tiempo
                  </span>
                ) : situacion.tipo === "vencida" ? (
                  <span className="ml-2 text-red-500 font-medium flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    {textoSituacion}
                  </span>
                ) : (
                  // Todavía no venció: antes salía "Vencida: 0 días" en rojo.
                  <span className="ml-2 text-sky-600 font-medium">
                    {textoSituacion}
                  </span>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-gray-500" />
              <span className="font-medium">Fecha de pago:</span>
              <span>{formatDate(statement.fecha_pago)}</span>
            </div>

            <div className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-gray-500" />
              <span className="font-medium">Pago parcial:</span>
              {statement.pago_parcial ? statement.pago_parcial : "N/A"}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default Info;