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
  /** Importes que Excel no pudo calcular (#REF!, #N/A…), por columna. */
  importesConError: ImporteConError[];
}

export interface ImporteConError {
  clave: string;
  titulo: string;
  /** Filas del Excel con la fórmula rota. */
  filas: number[];
  /** La columna no tiene ningún importe que se pueda leer. */
  sinValores: boolean;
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

// Importes que valen $0 si la celda está vacía. SheetJS omite las celdas con
// error de fórmula, así que sin mirarlas aparte se confunden con las vacías.
const IMPORTES_OPCIONALES = [
  "adicionales",
  "suma_no_remunerativa",
  "ad_remunerativo",
];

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

/** Número de columna de cada título, con los nombres que usa sheet_to_json. */
const columnasPorTitulo = (hoja?: XLSX.WorkSheet): Record<string, number> => {
  if (!hoja?.["!ref"]) return {};

  // Los títulos salen de su fila y no de los datos: una columna vacía en todas
  // las filas no aparece en ninguna. Se arma una hoja con esa fila y, debajo,
  // el número de cada columna.
  const { s: desde, e: hasta } = XLSX.utils.decode_range(hoja["!ref"]);
  const sonda: XLSX.WorkSheet = {
    "!ref": XLSX.utils.encode_range(desde, { r: desde.r + 1, c: hasta.c }),
  };
  for (let c = desde.c; c <= hasta.c; c++) {
    const celda = XLSX.utils.encode_cell({ r: desde.r, c });
    if (hoja[celda]) sonda[celda] = hoja[celda];
    sonda[XLSX.utils.encode_cell({ r: desde.r + 1, c })] = { t: "n", v: c };
  }
  return XLSX.utils.sheet_to_json<Record<string, number>>(sonda)[0] ?? {};
};

// Safari 13 no tiene Blob.arrayBuffer().
const leerBytes = (archivo: Blob): Promise<ArrayBuffer> =>
  typeof archivo.arrayBuffer === "function"
    ? archivo.arrayBuffer()
    : new Response(archivo).arrayBuffer();

/** Lee la primera hoja. Lanza un error si el archivo no se puede abrir. */
export const leerExcelDeclaracion = async (
  archivo: Blob
): Promise<PlanillaDeclaracion> => {
  const libro = XLSX.read(await leerBytes(archivo));
  const hoja = libro.Sheets[libro.SheetNames[0]];
  const crudas = XLSX.utils.sheet_to_json<Record<string, any>>(hoja);

  const columnaDe = columnasPorTitulo(hoja);
  const titulos = Object.keys(columnaDe);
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

  const importesConError = IMPORTES_OPCIONALES.flatMap((clave) => {
    const titulo = usadas.get(clave);
    if (titulo === undefined) return [];
    const conError = crudas
      .map((cruda) => cruda.__rowNum__ as number)
      .filter(
        (r) => hoja[XLSX.utils.encode_cell({ r, c: columnaDe[titulo] })]?.t === "e"
      )
      .map((r) => r + 1);
    if (conError.length === 0) return [];
    return [
      {
        clave,
        titulo: titulo.trim(),
        filas: conError,
        sinValores: crudas.every((cruda) => cruda[titulo] === undefined),
      },
    ];
  });

  return {
    filas,
    numerosDeFila: crudas.map((cruda) => cruda.__rowNum__ + 1),
    columnas: Array.from(usadas.keys()),
    sinUsar: Array.from(new Set(sinUsar)),
    importesConError,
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

/**
 * Una columna obligatoria con puros errores no se puede cargar: valdría $0 para
 * todos sin que nadie lo sepa. Con errores sólo en algunas filas se avisa.
 */
export const impideCargar = ({ clave, sinValores }: ImporteConError) =>
  sinValores && clave === "suma_no_remunerativa";

const FILAS_A_NOMBRAR = 10;

/** "la fila 4", "las filas 4, 7 y 9" o "las filas 4, 7, … y 12 más". */
export const nombrarFilas = (filas: number[]) => {
  if (filas.length === 1) return `la fila ${filas[0]}`;
  const visibles = filas.slice(0, FILAS_A_NOMBRAR);
  const resto = filas.length - visibles.length;
  const ultima = resto > 0 ? `${resto} más` : visibles.pop();
  return `las filas ${visibles.join(", ")} y ${ultima}`;
};

/** Avisos (no bloquean la carga) sobre columnas que no suman a la declaración. */
export const avisosDeColumnas = ({
  filas,
  columnas,
  sinUsar,
  importesConError,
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
  importesConError.forEach((importe) => {
    // Lo informa validateStatementRows, como error.
    if (impideCargar(importe)) return;
    const { titulo, filas: conError } = importe;
    avisos.push(
      `La columna ${titulo} tiene errores de fórmula (#N/A, #REF!…) en ${nombrarFilas(conError)}: ahí se toma como $0. Si tiene que llevar un importe, corregilo en Excel.`
    );
  });
  return avisos;
};
