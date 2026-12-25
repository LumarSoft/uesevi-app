import { Badge } from "@/components/ui/badge";

/** Nombre de la empresa de una declaración, con la leyenda si fue eliminada. */
export const NombreEmpresa = ({
  nombre,
  eliminada,
}: {
  nombre: string;
  eliminada?: boolean;
}) => (
  <>
    {nombre}
    {eliminada && (
      <Badge variant="secondary" className="ml-2 whitespace-nowrap">
        Empresa eliminada
      </Badge>
    )}
  </>
);
