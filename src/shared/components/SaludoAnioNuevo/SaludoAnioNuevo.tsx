"use client";

import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSaludoAnioNuevo } from "@/shared/hooks/useSaludoAnioNuevo";
import { Papelitos } from "./Papelitos";

const WEB_LUMARSOFT = "https://lumarsoft.com";

/** Saludo de año nuevo, al ingresar al panel de administración. */
export default function SaludoAnioNuevo() {
  const { abierto, cerrar } = useSaludoAnioNuevo();

  return (
    <Dialog open={abierto} onOpenChange={(abrir) => !abrir && cerrar()}>
      <DialogContent className="max-w-[calc(100%-2rem)] overflow-hidden rounded-lg px-6 pb-5 pt-14 text-center sm:max-w-sm">
        <Papelitos />
        <p className="text-5xl font-bold tabular-nums tracking-tight text-primary">2027</p>
        <DialogHeader className="items-center text-center sm:text-center">
          <DialogTitle className="text-xl">¡Feliz año nuevo!</DialogTitle>
          <DialogDescription className="[text-wrap:balance]">
            Gracias por trabajar con Lumarsoft. Te deseamos un gran 2027.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-2 flex flex-col gap-1">
          <Button size="lg" className="w-full" onClick={cerrar}>
            Continuar
          </Button>
          <Button variant="link" className="w-full" asChild>
            <a href={WEB_LUMARSOFT} target="_blank" rel="noopener noreferrer">
              lumarsoft.com
              <ExternalLink aria-hidden className="ml-1.5 h-3.5 w-3.5" />
            </a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
