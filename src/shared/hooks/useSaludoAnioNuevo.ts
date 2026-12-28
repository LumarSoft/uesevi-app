import { useSyncExternalStore } from "react";
import { userStore } from "@/shared/stores/userStore";
import { decodeJWT, isTokenExpired } from "@/shared/utils/tokenUtils";
import { marcarSaludoVisto, saludoPendiente } from "@/shared/utils/saludoAnioNuevo";

const oyentes = new Set<() => void>();
// Lo mantiene cerrado en esta visita aunque el navegador no pueda guardarlo.
let cerrado = false;

const almacen = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

function suscribir(oyente: () => void): () => void {
  oyentes.add(oyente);
  // Cerrarlo en una pestaña lo cierra en las demás.
  window.addEventListener("storage", oyente);
  return () => {
    oyentes.delete(oyente);
    window.removeEventListener("storage", oyente);
  };
}

const pendiente = () => !cerrado && saludoPendiente(almacen(), Date.now());

function cerrar(): void {
  cerrado = true;
  marcarSaludoVisto(almacen());
  oyentes.forEach((oyente) => oyente());
}

/** Saludo de año nuevo: si está en pantalla (sólo con sesión de administrador) y cómo cerrarlo. */
export function useSaludoAnioNuevo(): { abierto: boolean; cerrar: () => void } {
  const token = userStore((estado) => estado.token);
  const falta = useSyncExternalStore(suscribir, pendiente, () => false);
  // Con la sesión vencida o de una empresa, el layout manda al login: no aparece en el medio.
  const abierto =
    falta && token !== null && !isTokenExpired(token) && decodeJWT(token)?.rol === "admin";
  return { abierto, cerrar };
}
