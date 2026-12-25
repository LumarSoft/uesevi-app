// Lectura del Excel de una declaración jurada (importación y rectificación).

import * as XLSX from "xlsx";

export interface PlanillaDeclaracion {
  /** Filas con las claves que espera la API. */
  filas: Record<string, any>[];
  /** Número de cada fila en el Excel (las filas en blanco no se leen). */
  numerosDeFila: number[];
  /** Claves de la API que tienen columna en el archivo, aunque esté vacía. */
  columnas: string[];
  /** Títulos de las columnas con datos que el sistema no usa. */
  sinUsar: string[];
}

// Título sin acentos → clave de la API. "categora" y "sueldo_bsico" son así: la
// clave de siempre sale de borrar la letra acentuada, y la API las espera igual.
const CLAVES = new Map([
  ["nombre", "nombre"],
  ["apellido", "apellido"],
  ["cuil", "cuil"],
  ["adherido_a_sindicato", "adherido_a_sindicato"],
  ["categoria", "categora"],
  ["sueldo_basico", "sueldo_bsico"],
  ["adicionales", "adicionales"],
  ["suma_no_remunerativa", "suma_no_remunerativa"],
  ["ad_remunerativo", "ad_remunerativo"],
]);
const CLAVES_API = new Set(CLAVES.values());

const claveDeSiempre = (titulo: string) =>
  titulo
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^\w_]/g, "");

// Sólo perdona acentos y espacios de más. Sin sinónimos ("Adicional
// remunerativo"): sumarían importes que hoy no se cuentan sin que nadie lo sepa.
const claveTolerante = (titulo: string) =>
  CLAVES.get(
    claveDeSiempre(titulo.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, ""))
  );

/** Qué título se usa para cada clave de la API. */
const elegirColumnas = (titulos: string[]) => {
  const usadas = new Map<string, string>();
  titulos.forEach((titulo) => {
    const clave = claveDeSiempre(titulo);
    if (CLAVES_API.has(clave)) usadas.set(clave, titulo);
  });
  // Los títulos aproximados sólo completan lo que falta: nunca pisan a uno que
  // ya se reconocía.
  titulos.forEach((titulo) => {
    const clave = claveTolerante(titulo);
    if (clave && !usadas.has(clave)) usadas.set(clave, titulo);
  });
  return usadas;
};

// SheetJS llama "__EMPTY" a la columna sin título y le agrega "_1" a la repetida.
const nombreParaMostrar = (titulo: string, titulos: string[]) => {
  const original = titulo.replace(/_\d+$/, "");
  if (original === "__EMPTY") return "(sin título)";
  return original !== titulo && titulos.includes(original)
    ? `${original.trim()} (repetida)`
    : titulo.trim();
};

const tieneDato = (valor: unknown) => String(valor ?? "").trim() !== "";

/** Lee la primera hoja. Lanza un error si el archivo no se puede abrir. */
export const leerExcelDeclaracion = async (
  archivo: Blob
): Promise<PlanillaDeclaracion> => {
  const libro = XLSX.read(await archivo.arrayBuffer());
  const hoja = libro.Sheets[libro.SheetNames[0]];
  const crudas = XLSX.utils.sheet_to_json<Record<string, any>>(hoja);

  // Los títulos salen de su fila y no de los datos: una columna vacía en todas
  // las filas no aparece en ninguna.
  let titulos: string[] = [];
  if (hoja?.["!ref"]) {
    const range = XLSX.utils.decode_range(hoja["!ref"]);
    range.e.r = range.s.r + 1;
    titulos = Object.keys(
      XLSX.utils.sheet_to_json<Record<string, any>>(hoja, {
        range,
        defval: "",
        blankrows: true,
      })[0] ?? {}
    );
  }

  const usadas = elegirColumnas(titulos);
  const enUso = new Set(usadas.values());

  const filas = crudas.map((cruda) => {
    const fila: Record<string, any> = {};
    Object.keys(cruda).forEach((titulo) => {
      fila[claveDeSiempre(titulo)] = cruda[titulo];
    });
    usadas.forEach((titulo, clave) => {
      if (cruda[titulo] !== undefined) fila[clave] = cruda[titulo];
    });
    if (fila.adicionales === undefined || fila.adicionales === "") {
      fila.adicionales = 0;
    }
    return fila;
  });

  const sinUsar = titulos
    .filter(
      (titulo) =>
        !enUso.has(titulo) && crudas.some((cruda) => tieneDato(cruda[titulo]))
    )
    .map((titulo) => nombreParaMostrar(titulo, titulos));

  return {
    filas,
    numerosDeFila: crudas.map((cruda) => cruda.__rowNum__ + 1),
    columnas: Array.from(usadas.keys()),
    sinUsar: Array.from(new Set(sinUsar)),
  };
};

/** Motivo para la persona cuando leerExcelDeclaracion falla. */
export const mensajeArchivoIlegible = (error: any): string =>
  // El navegador no deja leer un archivo que se guardó después de elegirlo.
  error?.name === "NotReadableError" || error?.name === "NotFoundError"
    ? "El archivo cambió desde que lo elegiste. Volvé a elegirlo y cargalo de nuevo."
    : /password|encrypt/i.test(String(error?.message ?? error))
    ? "El archivo está protegido con contraseña. Sacale la contraseña en Excel, guardalo y volvé a elegirlo."
    : "No se pudo leer el archivo. Verificá que sea un Excel válido (.xlsx o .xls) y que la primera hoja tenga los datos.";

/** Avisos (no bloquean la carga) sobre columnas que no suman a la declaración. */
export const avisosDeColumnas = ({
  filas,
  columnas,
  sinUsar,
}: PlanillaDeclaracion): string[] => {
  if (!filas.length) return [];

  const avisos: string[] = [];
  if (sinUsar.length > 0) {
    avisos.push(
      `Estas columnas no se tienen en cuenta: ${sinUsar.join(", ")}. Si alguna tiene importes, revisá que el título esté escrito como en la planilla modelo.`
    );
  }
  if (!columnas.includes("adicionales")) {
    avisos.push(
      "Falta la columna Adicionales: se toma como $0 para todos los empleados."
    );
  }
  return avisos;
};
