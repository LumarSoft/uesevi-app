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
import { deleteData } from "@/services/mysql/functions";
import { IEmpresa } from "@/shared/types/Querys/IEmpresa";
import { Trash2 } from "lucide-react";
import { toast } from "react-toastify";

export const Delete = ({
  data,
  onDataDelete,
}: {
  data: IEmpresa;
  onDataDelete: (updateItem: IEmpresa) => void;
}) => {
  const handleDelete = async () => {
    try {
      const result = await deleteData("companies/:id", data.id);
      if (result.ok) {
        toast.success("Empresa eliminada exitosamente");
        onDataDelete(data);
      } else {
        toast.error("Error al eliminar la empresa");
      }
    } catch (error) {
      console.error("Failed to delete company:", error);
      toast.error("Error al eliminar la empresa");
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button className="bg-red-600 hover:bg-red-700 text-white flex gap-2">
          Eliminar <Trash2 />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            ¿Seguro que querés eliminar {data.nombre}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            La empresa sale de todos los listados y no puede volver a ingresar.
            Sus declaraciones no se borran: siguen en Declaraciones con la
            leyenda &ldquo;Empresa eliminada&rdquo;. No se puede deshacer.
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
