/**
 * Validación del Excel de declaraciones juradas (importación y rectificación).
 *
 * Espeja las reglas del backend (api/utils/employeeImportValidation.js) para
 * que la empresa vea los errores ANTES de enviar el archivo, con el número de
 * fila del Excel. Antes solo se miraban las columnas de la primera fila, así
 * que una fila sin CUIL pasaba el control del front, fallaba en la base y la
 * carga se reportaba como exitosa igual.
 */

import { REQUIRED_COLUMNS } from "@/modules/company/empleados/importacion/constants/excelSchema";
import {
  impideCargar,
  nombrarFilas,
  type PlanillaDeclaracion,
} from "@/shared/utils/leerExcelDeclaracion";

export interface RowError {
  fila: number | null;
  campo: string | null;
  mensaje: string;
}

export const FIELD_LABELS: Record<string, string> = {
  nombre: "Nombre",
  apellido: "Apellido",
  cuil: "CUIL",
  adherido_a_sindicato: "Adherido a sindicato",
  categora: "Categoría",
  sueldo_bsico: "Sueldo básico",
  adicionales: "Adicionales",
  suma_no_remunerativa: "Suma no remunerativa",
  ad_remunerativo: "Adicional remunerativo",
};

const text = (value: unknown) => String(value ?? "").trim();

/** Deja el CUIL en solo dígitos: acepta "20-12345678-9", "20 12345678 9", etc. */
export const normalizeCuil = (value: unknown) => text(value).replace(/\D/g, "");

const AFILIADO_VALUES = ["si", "sí", "true", "verdadero", "1"];
const NO_AFILIADO_VALUES = ["no", "false", "falso", "0"];

export const isAfiliado = (value: unknown) =>
  AFILIADO_VALUES.includes(text(value).toLowerCase());

export const isValidSindicatoValue = (value: unknown) => {
  const v = text(value).toLowerCase();
  return AFILIADO_VALUES.includes(v) || NO_AFILIADO_VALUES.includes(v);
};

/** Convierte a número aceptando "1234,56" y "$ 1.234,56". null si no es número. */
export const parseAmount = (value: unknown): number | null => {
  if (value === undefined || value === null || text(value) === "") return 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;

  let raw = text(value).replace(/\s|\$/g, "");
  if (raw.includes(",")) {
    raw = raw.replace(/\./g, "").replace(",", ".");
  }

  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

const error = (
  fila: number | null,
  field: string | null,
  mensaje: string
): RowError => ({
  fila,
  campo: field ? FIELD_LABELS[field] || field : null,
  mensaje,
});

/** Columnas obligatorias sin título en el archivo (mal escrito o ausente). */
export const getMissingColumns = (columnas: string[]): string[] =>
  REQUIRED_COLUMNS.filter(
    // Adicionales puede faltar: se toma como $0 (se avisa al elegir el archivo).
    (col) => col !== "adicionales" && !columnas.includes(col)
  ).map((col) => FIELD_LABELS[col] || col);

/**
 * Valida todas las filas del Excel.
 * @param planilla          Lo que devuelve leerExcelDeclaracion.
 * @param validCategories   Nombres de categorías del sistema. Si viene vacío no se valida la categoría contra el sistema.
 */
export const validateStatementRows = (
  {
    filas: rows,
    numerosDeFila,
    columnas,
    importesConError,
  }: Omit<PlanillaDeclaracion, "sinUsar">,
  validCategories: string[] = []
): RowError[] => {
  const errors: RowError[] = [];

  if (!rows.length) {
    return [
      error(
        null,
        null,
        "El archivo no contiene datos. Verificá que la primera hoja tenga los empleados y los encabezados correctos."
      ),
    ];
  }

  const missingColumns = getMissingColumns(columnas);
  if (missingColumns.length > 0) {
    errors.push(
      error(
        null,
        null,
        `Faltan columnas obligatorias en el archivo: ${missingColumns.join(", ")}`
      )
    );
    return errors;
  }

  importesConError.filter(impideCargar).forEach(({ clave, filas }) => {
    errors.push(
      error(
        null,
        null,
        `La columna ${FIELD_LABELS[clave]} no tiene ningún importe: hay errores de fórmula (#N/A, #REF!…) en ${nombrarFilas(filas)}. Corregilos en Excel, guardá el archivo y volvé a elegirlo.`
      )
    );
  });

  const categories = new Map(
    validCategories
      .filter(Boolean)
      .map((name) => [name.trim().toLowerCase(), name])
  );

  const seenCuils = new Map<string, number>();

  rows.forEach((row, index) => {
    const fila = numerosDeFila[index];
    const nombre = text(row?.nombre);
    const apellido = text(row?.apellido);
    const cuil = normalizeCuil(row?.cuil);
    const categoria = text(row?.categora);

    if (!nombre) errors.push(error(fila, "nombre", "El nombre no puede estar vacío"));
    if (!apellido)
      errors.push(error(fila, "apellido", "El apellido no puede estar vacío"));

    if (!cuil) {
      const quien = `${nombre} ${apellido}`.trim();
      errors.push(
        error(
          fila,
          "cuil",
          `Falta el CUIL${
            quien ? ` de ${quien}` : ""
          }. Es obligatorio para identificar al empleado.`
        )
      );
    } else if (cuil.length !== 11) {
      errors.push(
        error(
          fila,
          "cuil",
          `El CUIL "${text(row?.cuil)}" debe tener 11 dígitos (tiene ${cuil.length})`
        )
      );
    } else if (seenCuils.has(cuil)) {
      errors.push(
        error(
          fila,
          "cuil",
          `CUIL duplicado: ${cuil} ya fue declarado en la fila ${seenCuils.get(cuil)}`
        )
      );
    } else {
      seenCuils.set(cuil, fila);
    }

    if (!categoria) {
      errors.push(error(fila, "categora", "La categoría no puede estar vacía"));
    } else if (categories.size > 0 && !categories.has(categoria.toLowerCase())) {
      errors.push(
        error(
          fila,
          "categora",
          `La categoría "${categoria}" no existe en el sistema. Revisá las opciones disponibles.`
        )
      );
    }

    if (!isValidSindicatoValue(row?.adherido_a_sindicato)) {
      errors.push(
        error(
          fila,
          "adherido_a_sindicato",
          `Valor inválido "${text(row?.adherido_a_sindicato)}". Debe ser Sí o No.`
        )
      );
    }

    const amountFields: { field: string; required: boolean }[] = [
      { field: "sueldo_bsico", required: true },
      { field: "adicionales", required: false },
      { field: "suma_no_remunerativa", required: false },
      { field: "ad_remunerativo", required: false },
    ];

    amountFields.forEach(({ field, required }) => {
      const value = row?.[field];
      const isEmpty = value === undefined || value === null || text(value) === "";

      if (isEmpty) {
        if (required) {
          errors.push(
            error(
              fila,
              field,
              `${FIELD_LABELS[field]} es obligatorio y no puede estar vacío`
            )
          );
        }
        return;
      }

      const parsed = parseAmount(value);
      if (parsed === null) {
        errors.push(
          error(
            fila,
            field,
            `${FIELD_LABELS[field]} debe ser un número (se recibió "${text(value)}")`
          )
        );
        return;
      }

      if (parsed < 0) {
        errors.push(
          error(fila, field, `${FIELD_LABELS[field]} no puede ser negativo`)
        );
      }
    });
  });

  return errors;
};

/**
 * Errores para mostrar cuando la API rechazó la carga. Devuelve null si no
 * contestó ella (conexión cortada, 502 de un intermediario): ahí no se sabe si
 * la declaración se guardó.
 *
 * La API no conoce las filas en blanco y numera `índice + 2`, también dentro de
 * los textos ("ya fue declarado en la fila 7"): acá se pasa a la fila real.
 */
export const erroresDeLaApi = (
  result: {
    rechazoDeLaApi?: boolean;
    errors?: RowError[] | null;
    message?: string;
  },
  numerosDeFila: number[]
): RowError[] | null => {
  if (!result?.rechazoDeLaApi) return null;

  const filaReal = (fila: number) => numerosDeFila[fila - 2] ?? fila;
  const errores: RowError[] = result.errors?.length
    ? result.errors
    : [
        error(
          null,
          null,
          result.message || "El servidor rechazó la carga. No se guardó ningún dato."
        ),
      ];

  return errores.map((e) => ({
    ...e,
    fila: e.fila ? filaReal(e.fila) : null,
    mensaje: e.mensaje.replace(
      /\b(fila) (\d+)/gi,
      (_, palabra, numero) => `${palabra} ${filaReal(Number(numero))}`
    ),
  }));
};
