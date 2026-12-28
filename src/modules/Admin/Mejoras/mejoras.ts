// Registro de mejoras del sistema que ve el personal de UESEVI en el panel
// (Admin → Mejoras).
//
// CÓMO AGREGAR UNA: sumar un objeto ARRIBA DE TODO (el más nuevo primero) en el
// mismo PR que trae el cambio, con la fecha en que llega a producción. Textos
// para quien usa el sistema, no para programadores: qué cambia para la persona,
// sin nombres de archivos ni de tablas. `detalle` se muestra bajo "Qué cambia";
// `dondeVerlo` (opcional) son los pasos para encontrarlo, bajo "Dónde verlo":
// poner sólo los que se sepa con certeza. test/mejoras.test.mjs controla el
// formato y el orden.
//
// Sin imports en tiempo de ejecución: el test importa este .ts directo.

export const AREAS = [
  "Sitio público",
  "Portal de empresas",
  "Panel admin",
  "Todo el sistema",
] as const;
export type AreaMejora = (typeof AREAS)[number];

export const TIPOS = ["Nuevo", "Mejora", "Corrección", "Seguridad"] as const;
export type TipoMejora = (typeof TIPOS)[number];

export interface Mejora {
  /** AAAA-MM-DD: el día en que llegó a producción. */
  fecha: string;
  titulo: string;
  detalle: string;
  /** Pasos para encontrar el cambio en el sistema. */
  dondeVerlo?: string[];
  area: AreaMejora;
  tipo: TipoMejora;
}

export const MEJORAS: Mejora[] = [
  {
    fecha: "2026-12-28",
    titulo: "El Panel de Pagos controla el año de la fecha de pago",
    detalle:
      "Si en el año se escribía \"26\" en lugar de \"2026\", el pago quedaba guardado en el año 26 y no aparecía en la vista por fecha de cobro. Ahora el sistema no lo guarda y pide el año completo. Además avisa si la fecha es anterior al mes declarado o todavía no llegó, pero en esos casos deja guardar igual.",
    dondeVerlo: [
      "Panel de Pagos → una empresa → confirmar o editar un pago, en \"Fecha de pago real\".",
    ],
    area: "Panel admin",
    tipo: "Corrección",
  },
  {
    fecha: "2026-12-25",
    titulo: "Cargar o corregir un mes viejo ya no cambia los empleados actuales",
    detalle:
      "Cuando una empresa cargaba o rectificaba una declaración de un mes anterior, sus empleados vigentes quedaban reemplazados por los de ese mes hasta la próxima carga. Ahora los empleados vigentes son siempre los de la declaración del mes más reciente. La del mes viejo se guarda completa, con sus empleados y sus importes, como siempre.",
    area: "Todo el sistema",
    tipo: "Corrección",
  },
  {
    fecha: "2026-12-25",
    titulo: "Eliminar una declaración cobrada ya no borra el cobro",
    detalle:
      "Al eliminar una declaración que tenía el pago confirmado, el cobro desaparecía de los totales. Ahora se conserva, con la leyenda de a qué declaración pertenecía. Si después se presenta de nuevo ese mes, al confirmar el pago se avisa que ya había un cobro, para no contarlo dos veces.",
    dondeVerlo: [
      "Panel de Pagos → una empresa → \"Historial de pagos\", columna \"Origen\".",
      "En la grilla del Panel de Pagos aparece \"Cobrado … (DDJJ eliminada)\" en ese mes.",
    ],
    area: "Panel admin",
    tipo: "Corrección",
  },
  {
    fecha: "2026-12-25",
    titulo: "Las declaraciones de una empresa eliminada dicen de quién eran",
    detalle:
      "Al eliminar una empresa, sus declaraciones dejaban de aparecer. Ahora siguen en Declaraciones con el nombre y la leyenda \"Empresa eliminada\". También volvieron las de empresas eliminadas antes: de ésas sólo quedó el número.",
    dondeVerlo: [
      "Declaraciones → en el buscador, las empresas eliminadas aparecen al final de la lista.",
    ],
    area: "Panel admin",
    tipo: "Corrección",
  },
  {
    fecha: "2026-12-25",
    titulo: "Fichas de afiliación: se elimina la ficha correcta",
    detalle:
      "Después de cambiarle la empresa a una ficha sin CUIL, todas las fichas sin CUIL se veían iguales y se podía eliminar otra por error. Quedó corregido, y al eliminar se muestran los datos de la ficha para confirmar que es ésa.",
    dondeVerlo: ["Fichas de afiliación → botón rojo de cada fila."],
    area: "Panel admin",
    tipo: "Corrección",
  },
  {
    fecha: "2026-12-25",
    titulo: "Errores más claros al cargar el Excel de la DDJJ",
    detalle:
      "Al cargar o rectificar una declaración, cada error dice la fila exacta del Excel, aunque haya filas en blanco, y se puede recorrer la lista completa. Apenas se elige el archivo se avisa si hay columnas que no se van a tener en cuenta o importes con errores de fórmula. También se distingue si el archivo está dañado, si tiene contraseña o si se cortó la conexión. Los títulos con un espacio de más o sin acento ahora se reconocen: antes esa columna podía quedar en $0 sin aviso.",
    dondeVerlo: [
      "Portal de empresas → pantalla de carga de la declaración, al elegir el archivo.",
    ],
    area: "Portal de empresas",
    tipo: "Mejora",
  },
  {
    fecha: "2026-12-24",
    titulo: "La sesión dura tres horas",
    detalle:
      "Antes se cerraba a la hora de haber ingresado, aunque se estuviera trabajando. Ahora dura tres horas, tanto en el panel como en el portal de empresas.",
    area: "Todo el sistema",
    tipo: "Mejora",
  },
  {
    fecha: "2026-12-24",
    titulo: "El Panel de Pagos avisa si una empresa debe de otro año",
    detalle:
      "El panel muestra un año por vez, así que al cambiar de año todas las empresas iban a figurar \"Al día\" aunque debieran meses del anterior. Ahora \"Al día\" también tiene en cuenta lo vencido de otros años, desde 2025, y si la empresa debe de otro año aparece \"Debe 2026\" (o el que corresponda).",
    dondeVerlo: [
      "Panel de Pagos → última columna de la grilla: al pasar el mouse por \"Debe 2026\" se ve cuántos meses son.",
      "Para ver esos meses, elegir ese año en el filtro: se muestran desde enero.",
    ],
    area: "Panel admin",
    tipo: "Corrección",
  },
  {
    fecha: "2026-12-24",
    titulo: "Editar un pago ya no cambia el interés",
    detalle:
      "Al abrir un pago guardado, el interés acordado a mano se reemplazaba solo por el automático, y al guardar cambiaba el importe. Ahora se mantiene lo guardado y sólo se recalcula si se cambia la fecha de pago o se vuelve a tildar \"Calcular interés por mora\".",
    dondeVerlo: ["Panel de Pagos → una empresa → \"Editar\" en el historial de pagos."],
    area: "Panel admin",
    tipo: "Corrección",
  },
  {
    fecha: "2026-12-24",
    titulo: "Intereses de declaraciones de años anteriores",
    detalle:
      "En Declaraciones, al cargar la fecha de pago de un período de un año anterior el interés quedaba en $0 y el vencimiento se corría un año. Ahora se calcula igual que en el Panel de Pagos y el vencimiento no se toca. Las declaraciones cargadas antes de este cambio no se modificaron.",
    area: "Panel admin",
    tipo: "Corrección",
  },
  {
    fecha: "2026-12-24",
    titulo: "La tasa de interés acepta coma",
    detalle:
      "Si se escribía la tasa con coma (0,2) se guardaba como 0% sin avisar. Ahora se puede usar coma o punto, no se acepta un valor vacío, cero o mayor a 1% diario, y al guardar se muestra la tasa que quedó.",
    area: "Panel admin",
    tipo: "Corrección",
  },
  {
    fecha: "2026-12-21",
    titulo: "Los afiliados en licencia vuelven a contarse",
    detalle:
      "Un afiliado con el estado de empleo en \"Licencia\" (o sin estado cargado) no aparecía en el listado de afiliados ni se contaba en la tarjeta del dashboard, aunque su empresa lo declarara todos los meses. Ahora cuenta todo afiliado que figure en la última declaración jurada de su empresa, sin importar ese estado. El total de empleados del dashboard se corrigió de la misma forma.",
    dondeVerlo: [
      "Dashboard → tarjeta \"Empleados afiliados\": el número ya los incluye.",
      "Menú del panel → Usuarios → Afiliados: el buscador ya los encuentra por nombre, DNI o CUIL.",
    ],
    area: "Panel admin",
    tipo: "Corrección",
  },
  {
    fecha: "2026-11-27",
    titulo: "Nueva sección \"Mejoras\" en el panel",
    detalle:
      "Esta misma página: reúne todo lo que vamos sumando y corrigiendo en el sistema, de lo más nuevo a lo más viejo. La primera vez que se entra al panel, una presentación corta la muestra y explica cómo leerla.",
    dondeVerlo: [
      "Menú del panel → Mejoras (el cohete), la última opción.",
      "\"Filtrar\" deja ver un área o un tipo de cambio; los filtros aplicados quedan a la vista y se quitan de a uno.",
      "Para volver a ver la presentación: \"Ver presentación\", arriba a la derecha de la página.",
    ],
    area: "Panel admin",
    tipo: "Nuevo",
  },
  {
    fecha: "2026-11-27",
    titulo: "Propuestas: contanos qué te gustaría mejorar",
    detalle:
      "En Mejoras, la pestaña \"Propuestas\" permite sugerir cambios para el sistema. Todas quedan a la vista del equipo, con su estado (Recibida, En curso, Hecha) y la respuesta del equipo de desarrollo.",
    dondeVerlo: [
      "Mejoras → pestaña Propuestas: escribí un título y contanos tu idea.",
      "Debajo están todas las propuestas, con su estado y nuestra respuesta.",
    ],
    area: "Panel admin",
    tipo: "Nuevo",
  },
  {
    fecha: "2026-11-27",
    titulo: "Panel de Pagos: \"Al día\" sólo si la empresa presentó y pagó",
    detalle:
      "Una empresa que dejó de presentar la declaración jurada aparecía \"Al día\". Ahora se muestran aparte los meses vencidos sin DDJJ (por ejemplo, \"2 sin DDJJ\" en amarillo), y el filtro suma la opción \"Sin DDJJ\". Se cuentan desde el primer mes que la empresa declaró.",
    dondeVerlo: [
      "Panel de Pagos → columna \"Pend.\": el cartel amarillo \"N sin DDJJ\".",
      "En el filtro de estado, la opción \"Sin DDJJ\" deja sólo esas empresas.",
      "En el detalle de cada empresa, la tarjeta \"Meses pendientes\".",
    ],
    area: "Panel admin",
    tipo: "Corrección",
  },
  {
    fecha: "2026-11-27",
    titulo: "Las DDJJ aprobadas ya no suman intereses día a día",
    detalle:
      "Si una declaración aprobada no tenía fecha de pago cargada, el \"Total a pagar\" seguía creciendo todos los días, en pantalla y en el PDF. Ahora queda fijo. Con fecha de pago, el interés se calcula hasta esa fecha, igual que siempre.",
    dondeVerlo: [
      "Declaraciones juradas → una aprobada sin fecha de pago: \"Intereses\" queda en $ 0.",
      "El PDF de la declaración muestra el mismo total.",
    ],
    area: "Todo el sistema",
    tipo: "Corrección",
  },
  {
    fecha: "2026-11-27",
    titulo: "Cuántos días faltan para el vencimiento",
    detalle:
      "Una DDJJ recién presentada mostraba \"Vencida: 0 días\" en rojo. Ahora dice \"Faltan 12 días\", \"Vence mañana\" o \"Vence hoy\", y el rojo queda sólo para las vencidas.",
    dondeVerlo: [
      "Al abrir una declaración que todavía no venció, al lado de la fecha de vencimiento. Se ve igual en el panel y en el portal de empresas.",
    ],
    area: "Portal de empresas",
    tipo: "Mejora",
  },
  {
    fecha: "2026-11-27",
    titulo: "El menú del celular del portal muestra las opciones de la empresa",
    detalle:
      "Desde el celular, el menú del portal mostraba las opciones del panel de UESEVI y al tocar cualquiera se cerraba la sesión. Ahora muestra Declaración jurada, Historial, Mis empleados, Mi cuenta e Instructivo.",
    dondeVerlo: [
      "Portal de empresas desde el celular → botón de menú, arriba a la izquierda.",
    ],
    area: "Portal de empresas",
    tipo: "Corrección",
  },
  {
    fecha: "2026-11-27",
    titulo: "El ingreso explica qué pasó",
    detalle:
      "Con la contraseña mal, la pantalla de ingreso se recargaba y borraba el email. Ahora queda todo escrito y dice \"Contraseña incorrecta\" o \"El correo electrónico no existe\". Si la sesión venció, lo avisa al volver a ingresar.",
    dondeVerlo: [
      "Ingreso de empresas o del panel, escribiendo mal la contraseña.",
      "Al volver a entrar después de que la sesión venció (dura tres horas).",
    ],
    area: "Todo el sistema",
    tipo: "Mejora",
  },
  {
    fecha: "2026-11-27",
    titulo: "Inicio, Noticias y Escalas cargan más rápido",
    detalle:
      "La página de inicio ya no espera a las noticias para mostrarse, y Noticias y Escalas dejaron de esperar un segundo y medio de más.",
    dondeVerlo: [
      "uesevi.org.ar → Inicio, Noticias y Escalas salariales.",
    ],
    area: "Sitio público",
    tipo: "Mejora",
  },
  {
    fecha: "2026-11-27",
    titulo: "Vista previa al compartir por WhatsApp",
    detalle:
      "Al compartir el sitio aparece el logo de UESEVI, y al compartir una noticia, su título y su foto. Cada página tiene además su propio título en la pestaña del navegador.",
    dondeVerlo: [
      "Compartí uesevi.org.ar o una noticia por WhatsApp y mirá la vista previa antes de enviar.",
    ],
    area: "Sitio público",
    tipo: "Mejora",
  },
  {
    fecha: "2026-11-27",
    titulo: "Las contraseñas dejaron de quedar a la vista en el navegador",
    detalle:
      "Los formularios dejaban registradas en la consola del navegador las contraseñas que se escribían y datos de las declaraciones, como los CUIL. Ya no queda nada de eso.",
    area: "Todo el sistema",
    tipo: "Seguridad",
  },
  {
    fecha: "2026-11-26",
    titulo: "Pasar de página en Noticias ya no da error",
    detalle:
      "El botón \"Anterior\" de la primera página llevaba a una página inexistente. Ahora \"Anterior\" y \"Siguiente\" aparecen sólo cuando hay adónde ir.",
    area: "Sitio público",
    tipo: "Corrección",
  },
  {
    fecha: "2026-11-26",
    titulo: "Los errores ya no muestran detalles internos",
    detalle:
      "Cuando algo falla, el sistema muestra un mensaje claro y guarda el detalle técnico sólo para nosotros.",
    area: "Todo el sistema",
    tipo: "Seguridad",
  },
  {
    fecha: "2026-11-24",
    titulo: "Listado de afiliados con buscador",
    detalle:
      "Desde la tarjeta de afiliados del dashboard se abre el listado completo, con búsqueda por nombre, DNI o CUIL.",
    dondeVerlo: [
      "Dashboard → tarjeta \"Afiliados al día de la fecha\".",
    ],
    area: "Panel admin",
    tipo: "Nuevo",
  },
  {
    fecha: "2026-11-17",
    titulo: "La ficha de afiliación se carga desde el panel",
    detalle:
      "Dejó de ser un formulario abierto en el sitio: ahora la carga el personal de UESEVI desde el panel.",
    dondeVerlo: [
      "Menú del panel → Usuarios → Fichas de afiliación.",
    ],
    area: "Panel admin",
    tipo: "Seguridad",
  },
  {
    fecha: "2026-11-15",
    titulo: "Accesos públicos cerrados y aviso del día 15 más confiable",
    detalle:
      "Se cerraron accesos al sistema que no necesitaban estar abiertos. El aviso mensual a las empresas se envía de a tandas y reintenta los correos rechazados.",
    area: "Todo el sistema",
    tipo: "Seguridad",
  },
  {
    fecha: "2026-11-06",
    titulo: "\"Salario del mes\" en la página de inicio",
    detalle:
      "Los afiliados ven cómo se compone el salario vigente. El panel suma la sección \"Composición salarial\" para cargarlo cada mes.",
    dondeVerlo: [
      "uesevi.org.ar → sección \"Salario del mes\" en el inicio.",
      "Para cargarlo: menú del panel → Composición salarial.",
    ],
    area: "Sitio público",
    tipo: "Nuevo",
  },
  {
    fecha: "2026-10-13",
    titulo: "\"Mi cuenta\" para las empresas",
    detalle:
      "Cada empresa puede cambiar por su cuenta el email de acceso y la contraseña.",
    dondeVerlo: [
      "Portal de empresas → Mi cuenta.",
    ],
    area: "Portal de empresas",
    tipo: "Nuevo",
  },
  {
    fecha: "2026-08-18",
    titulo: "El Excel de la DDJJ se revisa antes de cargarlo",
    detalle:
      "Si el archivo tiene errores, el portal dice en qué fila está cada uno y qué corregir, antes de enviarlo.",
    area: "Portal de empresas",
    tipo: "Mejora",
  },
  {
    fecha: "2026-08-12",
    titulo: "Panel de Pagos: vista por fecha de cobro",
    detalle:
      "Además de la vista por período, el panel puede mostrar lo cobrado según el mes en que entró la plata.",
    area: "Panel admin",
    tipo: "Nuevo",
  },
  {
    fecha: "2026-07-31",
    titulo: "El aporte solidario incluye el presentismo",
    detalle:
      "Cada categoría tiene su presentismo, y el aporte solidario lo tiene en cuenta al cargar la DDJJ.",
    area: "Todo el sistema",
    tipo: "Mejora",
  },
  {
    fecha: "2026-07-20",
    titulo: "Una DDJJ por mes",
    detalle:
      "El sistema no deja cargar dos veces la declaración del mismo mes. Para corregirla se usa \"Rectificar\".",
    area: "Portal de empresas",
    tipo: "Mejora",
  },
  {
    fecha: "2026-07-14",
    titulo: "Panel de Pagos",
    detalle:
      "Seguimiento mes a mes de lo que pagó cada empresa, con confirmación de pagos, desglose por concepto y totales del año.",
    dondeVerlo: [
      "Menú del panel → Panel de Pagos.",
    ],
    area: "Panel admin",
    tipo: "Nuevo",
  },
  {
    fecha: "2026-06-24",
    titulo: "Plantilla del Excel para descargar",
    detalle:
      "Las empresas descargan la planilla de la DDJJ con las columnas correctas y un desplegable con las categorías vigentes.",
    area: "Portal de empresas",
    tipo: "Nuevo",
  },
];

const MESES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

/** "2026-11-27" → fecha local (sin corrimiento por zona horaria). */
export const fechaLocal = (fecha: string): Date => {
  const [y, m, d] = fecha.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/** "2026-11-27" → "27/11". */
export const diaYMes = (fecha: string): string => {
  const [, m, d] = fecha.split("-");
  return `${d}/${m}`;
};

/** Días entre la fecha de la mejora y hoy (0 = hoy). */
export const diasDesde = (fecha: string, hoy: Date = new Date()): number => {
  const inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return Math.round(
    (inicioHoy.getTime() - fechaLocal(fecha).getTime()) / (1000 * 60 * 60 * 24)
  );
};

/** "2026-11-27" → "27 de noviembre de 2026" (o sin el año). */
export const fechaLarga = (fecha: string, conAnio = true): string => {
  const [y, m, d] = fecha.split("-").map(Number);
  const texto = `${d} de ${MESES[m - 1].toLowerCase()}`;
  return conAnio ? `${texto} de ${y}` : texto;
};

/** "2026-06-24" → "junio de 2026". */
export const mesYAnio = (fecha: string): string => {
  const [y, m] = fecha.split("-").map(Number);
  return `${MESES[m - 1].toLowerCase()} de ${y}`;
};

export interface Entrega {
  fecha: string;
  mejoras: Mejora[];
}

/**
 * Agrupa por fecha: cada día que llegó algo a producción es una "entrega".
 * Mantiene el orden de la lista (la más nueva primero).
 */
export const agruparPorFecha = (mejoras: Mejora[]): Entrega[] => {
  const entregas: Entrega[] = [];
  for (const mejora of mejoras) {
    const ultima = entregas[entregas.length - 1];
    if (ultima && ultima.fecha === mejora.fecha) ultima.mejoras.push(mejora);
    else entregas.push({ fecha: mejora.fecha, mejoras: [mejora] });
  }
  return entregas;
};

const MESES_CORTOS = [
  "ene", "feb", "mar", "abr", "may", "jun",
  "jul", "ago", "sep", "oct", "nov", "dic",
];

/** "2026-11-27" → "27 nov 2026". */
export const fechaCorta = (fecha: string): string => {
  const [y, m, d] = fecha.split("-").map(Number);
  return `${d} ${MESES_CORTOS[m - 1]} ${y}`;
};
