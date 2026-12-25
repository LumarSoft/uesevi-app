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
import { IFormulario } from "@/shared/types/Querys/IFormulario";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { deleteData } from "@/services/mysql/functions";
import { toast } from "react-toastify";

export const DeleteInsc = ({
  data,
  onDelete,
}: {
  data: IFormulario;
  onDelete?: (id: number) => void;
}) => {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const result = await deleteData("forms/:id", data.id);
      if (!result.ok) {
        console.error("Failed to delete form");
        toast.error("No se pudo eliminar la ficha");
        return;
      }

      onDelete?.(data.id);

      toast.success("Ficha eliminada correctamente");
    } catch (error) {
      console.error(error);
      toast.error("No se pudo eliminar la ficha");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="destructive"
          size="icon"
          className="w-[100px]"
          disabled={isDeleting}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            ¿Seguro que querés eliminar esta ficha de afiliación?
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2">
              <p className="font-medium text-foreground">
                {data.nombre} {data.apellido}
              </p>
              <p>
                {[
                  data.cuil ? `CUIL ${data.cuil}` : "Sin CUIL",
                  data.dni ? `DNI ${data.dni}` : null,
                  data.empresa || null,
                  data.created ? `alta ${data.created}` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p>No se puede deshacer.</p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className="bg-red-600 hover:bg-red-700"
            disabled={isDeleting}
          >
            {isDeleting ? "Eliminando..." : "Sí, eliminar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
