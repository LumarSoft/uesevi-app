"use client";

import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  avisosDeColumnas,
  leerExcelDeclaracion,
} from "@/shared/utils/leerExcelDeclaracion";

/**
 * Avisa, apenas se elige el Excel de la declaración, qué columnas no se van a
 * tener en cuenta. No bloquea la carga.
 */
export const AvisoColumnasExcel = ({ file }: { file: File | null }) => {
  const [avisos, setAvisos] = useState<string[]>([]);

  useEffect(() => {
    setAvisos([]);
    if (!file) return;

    // Si se elige otro archivo mientras se lee éste, su aviso ya no corresponde.
    let vigente = true;
    leerExcelDeclaracion(file)
      .then((planilla) => {
        if (vigente) setAvisos(avisosDeColumnas(planilla));
      })
      // Si no se puede leer, el motivo se muestra al apretar "Cargar archivo".
      .catch(() => {});

    return () => {
      vigente = false;
    };
  }, [file]);

  if (avisos.length === 0) return null;

  return (
    <Alert className="border-amber-300 bg-amber-50">
      <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-600" />
      <AlertDescription className="space-y-1 text-amber-800">
        {avisos.map((aviso) => (
          <p key={aviso}>{aviso}</p>
        ))}
      </AlertDescription>
    </Alert>
  );
};

export default AvisoColumnasExcel;
