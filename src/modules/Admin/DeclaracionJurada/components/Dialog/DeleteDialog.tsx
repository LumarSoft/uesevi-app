import React, { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Trash } from "lucide-react";
import { IDeclaracion } from "@/shared/types/Querys/IDeclaracion";
import { deleteData } from "@/services/mysql/functions";
import { toast } from "react-toastify";

export const DeleteDialog = ({
  statement,
  deleteStatement,
}: {
  statement: IDeclaracion;
  deleteStatement: (id: number) => void;
}) => {
  const handleDelete = async () => {
    try {
      const result = await deleteData("statements/:id", statement.id);
      if (result.ok) {
        toast.success(
          result.data?.cobroConservado
            ? "Declaración jurada eliminada. El cobro se sigue contando en el Panel de Pagos."
            : "Declaración jurada eliminada"
        );
        deleteStatement(statement.id);
      } else {
        // El borrado puede fallar en la base: antes la API respondía 200 igual
        // y el diálogo se cerraba sin avisar nada.
        toast.error(
          result.message || "No se pudo eliminar la declaración jurada"
        );
      }
    } catch (error) {
      console.log(error);
      toast.error("No se pudo eliminar la declaración jurada");
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button>
          <Trash />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            ¿Seguro que querés eliminar la declaración {statement.mes}/
            {statement.year} de {statement.nombre_empresa}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Se borra la declaración con su nómina y no se puede deshacer. Si ya
            tenía un pago confirmado en el Panel de Pagos, el cobro no se borra:{" "}
            {statement.empresa_eliminada
              ? "se sigue contando en los totales. Como la empresa está eliminada, después no vas a poder verlo ni desmarcarlo."
              : "queda con la leyenda de que pertenecía a esta declaración."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete}>
            Sí, eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
