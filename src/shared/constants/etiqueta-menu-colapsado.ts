/**
 * Clases de la etiqueta que aparece al pasar el mouse por un ícono del menú
 * lateral achicado. La usan el panel y el portal de empresas.
 *
 * - `pointer-events-none`: la etiqueta está dentro del link, así que aun
 *   invisible se quedaba con el mouse. Tapaba el botón de mostrar el menú (el
 *   clic iba a Dashboard) y una franja del contenido a la derecha del menú.
 * - `ml-8` → `ml-10`: arranca y termina a la derecha de BotonOcultarMenu, que
 *   sobresale 14 px del borde. Si se mueve o agranda ese botón, revisar esto.
 */
export const ETIQUETA_MENU_COLAPSADO =
  "pointer-events-none ml-8 text-background opacity-0 transition-all duration-300 group-hover:z-50 group-hover:ml-10 group-hover:rounded group-hover:bg-foreground group-hover:p-2 group-hover:opacity-100";
