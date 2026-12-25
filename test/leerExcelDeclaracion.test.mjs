// Lectura del Excel de la DDJJ y sus mensajes de error
// (src/shared/utils/leerExcelDeclaracion.ts y validateStatementRows.ts).
// Los libros se arman en memoria con personas y CUIL inventados.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import XLSX from "xlsx";
import {
  avisosDeColumnas,
  leerExcelDeclaracion,
  mensajeArchivoIlegible,
  nombrarFilas,
} from "../src/shared/utils/leerExcelDeclaracion.ts";

// validateStatementRows importa las columnas obligatorias con el alias "@/".
registerHooks({
  resolve: (ruta, contexto, siguiente) =>
    siguiente(
      ruta.startsWith("@/")
        ? new URL(`../src/${ruta.slice(2)}.ts`, import.meta.url).href
        : ruta,
      contexto
    ),
});
const { erroresDeLaApi, validateStatementRows } = await import(
  "../src/shared/utils/validateStatementRows.ts"
);

const TITULOS = [
  "Nombre",
  "Apellido",
  "CUIL",
  "Adherido a Sindicato",
  "Categoría",
  "Sueldo Básico",
  "Adicionales",
  "Suma no remunerativa",
];
const ANA = ["Ana", "Prueba", "20000000001", "Si", "Vigilador General", 1000, 50, 20];
const LUIS = ["Luis", "Ejemplo", "20000000002", "No", "Vigilador General", 900, 0, 10];
const CATEGORIAS = ["Vigilador General"];

const excel = (filas, bookType = "xlsx") => {
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), "Hoja 1");
  return new Blob([XLSX.write(libro, { type: "array", bookType })]);
};
const leer = (...filas) => leerExcelDeclaracion(excel(filas));
const conTitulo = (viejo, nuevo) => TITULOS.map((t) => (t === viejo ? nuevo : t));

test("la planilla modelo se lee entera y sin avisos", async () => {
  const modelo = await readFile(new URL("../public/importar-ejemplo.xlsx", import.meta.url));
  const planilla = await leerExcelDeclaracion(new Blob([modelo]));
  assert.deepEqual(planilla.numerosDeFila, [2, 3]);
  assert.equal(planilla.columnas.length, TITULOS.length);
  assert.deepEqual(avisosDeColumnas(planilla), []);
});

test("las filas salen con las claves que espera la API", async () => {
  const { filas } = await leer(TITULOS, ANA);
  assert.deepEqual(filas, [
    {
      nombre: "Ana",
      apellido: "Prueba",
      cuil: "20000000001",
      adherido_a_sindicato: "Si",
      categora: "Vigilador General",
      sueldo_bsico: 1000,
      adicionales: 50,
      suma_no_remunerativa: 20,
    },
  ]);
});

test("con filas en blanco intermedias informa la fila real", async () => {
  const repetida = [...LUIS];
  repetida[2] = ANA[2];
  const planilla = await leer(TITULOS, [], ANA, [], [], repetida);
  assert.deepEqual(planilla.numerosDeFila, [3, 6]);

  const errores = validateStatementRows(planilla, CATEGORIAS);
  assert.equal(errores.length, 1);
  assert.equal(errores[0].fila, 6);
  assert.match(errores[0].mensaje, /en la fila 3$/);
});

test("reconoce títulos sin acento, en mayúsculas o con espacios de más", async () => {
  const planilla = await leer(
    [" NOMBRE", "apellido ", "CUIL ", "Adherido  a sindicato", "Categoria", "Sueldo Basico", "ADICIONALES ", "Suma no remunerativa ", "AD REMUNERATIVO "],
    [...ANA, 30]
  );
  assert.deepEqual(validateStatementRows(planilla, CATEGORIAS), []);
  assert.deepEqual(avisosDeColumnas(planilla), []);
  const [fila] = planilla.filas;
  assert.equal(fila.categora, "Vigilador General");
  assert.deepEqual(
    [fila.sueldo_bsico, fila.adicionales, fila.suma_no_remunerativa, fila.ad_remunerativo],
    [1000, 50, 20, 30]
  );
});

test("un título aproximado no pisa al que ya se reconocía", async () => {
  for (const titulos of [
    [...TITULOS, "Sueldo Basico"],
    ["Sueldo Basico", ...TITULOS],
  ]) {
    const fila = titulos[0] === "Nombre" ? [...ANA, 5] : [5, ...ANA];
    const planilla = await leer(titulos, fila);
    assert.equal(planilla.filas[0].sueldo_bsico, 1000);
    assert.deepEqual(planilla.sinUsar, ["Sueldo Basico"]);
  }
});

test("una columna obligatoria vacía es un error por fila, no una columna faltante", async () => {
  const sinSueldo = (fila) => fila.map((v, i) => (i === 5 ? null : v));
  const planilla = await leer(TITULOS, sinSueldo(ANA), sinSueldo(LUIS));
  const errores = validateStatementRows(planilla, CATEGORIAS);
  assert.deepEqual(errores.map((e) => [e.fila, e.campo]), [
    [2, "Sueldo básico"],
    [3, "Sueldo básico"],
  ]);
});

test("un importe opcional con la columna vacía vale 0; sin la columna, falta", async () => {
  const vacia = await leer(TITULOS, ANA.slice(0, 7), LUIS.slice(0, 7));
  assert.deepEqual(validateStatementRows(vacia, CATEGORIAS), []);

  const ausente = await leer(TITULOS.slice(0, 7), ANA.slice(0, 7));
  const [error] = validateStatementRows(ausente, CATEGORIAS);
  assert.equal(error.fila, null);
  assert.match(error.mensaje, /Faltan columnas obligatorias.*Suma no remunerativa$/);
});

// Fórmulas rotas: SheetJS no las trae en las filas, como si estuvieran vacías.
const conErrores = (filas, celdas, bookType = "xlsx") => {
  const hoja = XLSX.utils.aoa_to_sheet(filas);
  celdas.forEach((celda) => {
    hoja[celda] = { t: "e", v: 0x17, w: "#REF!" };
  });
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, "Hoja 1");
  return leerExcelDeclaracion(new Blob([XLSX.write(libro, { type: "array", bookType })]));
};

test("una columna obligatoria con puros errores de fórmula no se carga en $0", async () => {
  for (const bookType of ["xlsx", "biff8"]) {
    const planilla = await conErrores([TITULOS, ANA, [], LUIS], ["H2", "H4"], bookType);
    const errores = validateStatementRows(planilla, CATEGORIAS);
    assert.equal(errores.length, 1);
    // El panel no muestra el campo de los errores sin fila: va en el texto.
    assert.equal(errores[0].fila, null);
    assert.match(errores[0].mensaje, /^La columna Suma no remunerativa .*errores de fórmula .* en las filas 2 y 4\./);
    assert.deepEqual(avisosDeColumnas(planilla), []);
  }
});

test("con errores de fórmula en algunas filas se carga, pero avisa cuáles", async () => {
  // Con una columna numérica en el título: JavaScript la ordena primero.
  const planilla = await conErrores(
    [["Legajo", 2024, ...TITULOS], [null, null, ...ANA], [null, null, ...LUIS]],
    ["I2", "I3", "J3"]
  );
  assert.deepEqual(validateStatementRows(planilla, CATEGORIAS), []);
  assert.deepEqual(planilla.filas.map((f) => [f.adicionales, f.suma_no_remunerativa]), [
    [0, 20],
    [0, undefined],
  ]);
  const avisos = avisosDeColumnas(planilla);
  assert.equal(avisos.length, 2);
  assert.match(avisos[0], /^La columna Adicionales .* en las filas 2 y 3: ahí se toma como \$0/);
  assert.match(avisos[1], /^La columna Suma no remunerativa .* en la fila 3: /);
});

test("los errores fuera de los empleados o de los importes no molestan", async () => {
  // Fila 4: fórmula arrastrada debajo del último empleado. J: columna ajena.
  const planilla = await conErrores([TITULOS, ANA, LUIS], ["H4", "J2"]);
  assert.deepEqual(planilla.importesConError, []);
  assert.equal(planilla.filas.length, 2);
  assert.deepEqual(validateStatementRows(planilla, CATEGORIAS), []);
});

test("nombra hasta diez filas", () => {
  assert.equal(nombrarFilas([4]), "la fila 4");
  assert.equal(nombrarFilas([4, 7, 9]), "las filas 4, 7 y 9");
  assert.equal(
    nombrarFilas(Array.from({ length: 13 }, (_, i) => i + 2)),
    "las filas 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 y 3 más"
  );
});

test("lee el archivo en un navegador sin Blob.arrayBuffer (Safari 13)", async () => {
  const archivo = excel([TITULOS, ANA]);
  archivo.arrayBuffer = undefined;
  assert.equal((await leerExcelDeclaracion(archivo)).filas[0].nombre, "Ana");
});

test("avisa qué columnas con datos no se usan, sin inventar sinónimos", async () => {
  const planilla = await leer(
    [...TITULOS, "Adicional remunerativo", "Legajo", null, "Adicionales"],
    [...ANA, 70, null, 5, 9]
  );
  assert.deepEqual(planilla.sinUsar, [
    "Adicional remunerativo",
    "(sin título)",
    "Adicionales (repetida)",
  ]);
  assert.equal(planilla.filas[0].ad_remunerativo, undefined);
  assert.equal(planilla.filas[0].adicionales, 50);
  assert.deepEqual(validateStatementRows(planilla, CATEGORIAS), []);
  assert.match(avisosDeColumnas(planilla)[0], /^Estas columnas no se tienen en cuenta: Adicional remunerativo, /);
});

test("sin la columna Adicionales se acepta en $0, pero avisa", async () => {
  const planilla = await leer(conTitulo("Adicionales", "Extras"), ANA);
  assert.equal(planilla.filas[0].adicionales, 0);
  assert.deepEqual(validateStatementRows(planilla, CATEGORIAS), []);
  const avisos = avisosDeColumnas(planilla);
  assert.equal(avisos.length, 2);
  assert.match(avisos[0], /Extras/);
  assert.match(avisos[1], /Adicionales.*\$0/);
});

test("un archivo sin empleados no avisa columnas: lo informa la validación", async () => {
  for (const planilla of [await leer(TITULOS), await leer([])]) {
    assert.deepEqual(avisosDeColumnas(planilla), []);
    assert.match(validateStatementRows(planilla)[0].mensaje, /no contiene datos/);
  }
});

test("un archivo cortado falla con un mensaje claro en vez de quedar colgado", async () => {
  for (const bookType of ["xlsx", "biff8"]) {
    const entero = excel([TITULOS, ANA, LUIS], bookType);
    await assert.rejects(
      leerExcelDeclaracion(entero.slice(0, entero.size / 2)),
      (error) => /Excel válido/.test(mensajeArchivoIlegible(error))
    );
  }
});

test("un archivo con contraseña lo dice", async () => {
  // Contenedor como el que guarda Excel al poner contraseña: sólo importa que
  // tenga los dos bloques cifrados, no su contenido.
  const cifrado = XLSX.CFB.utils.cfb_new();
  const info = new TextEncoder().encode("\x04\0\x04\0\x40\0\0\0<encryption></encryption>");
  XLSX.CFB.utils.cfb_add(cifrado, "/EncryptionInfo", Buffer.from(info));
  XLSX.CFB.utils.cfb_add(cifrado, "/EncryptedPackage", Buffer.alloc(5000, 7));
  await assert.rejects(
    leerExcelDeclaracion(new Blob([XLSX.CFB.write(cifrado, { type: "buffer" })])),
    (error) => /contraseña/.test(mensajeArchivoIlegible(error))
  );
});

test("los errores de la API pasan a la fila real, también dentro del texto", () => {
  const numerosDeFila = [3, 6, 9];
  const errores = erroresDeLaApi(
    {
      rechazoDeLaApi: true,
      message: "resumen",
      errors: [
        { fila: 4, campo: "CUIL", mensaje: "CUIL duplicado: 20000000001 ya fue declarado en la fila 2" },
        { fila: null, campo: null, mensaje: "General" },
      ],
    },
    numerosDeFila
  );
  assert.deepEqual(errores, [
    { fila: 9, campo: "CUIL", mensaje: "CUIL duplicado: 20000000001 ya fue declarado en la fila 3" },
    { fila: null, campo: null, mensaje: "General" },
  ]);

  const [sinDetalle] = erroresDeLaApi(
    { rechazoDeLaApi: true, errors: null, message: "Detalle: Fila 3: la categoría no existe" },
    numerosDeFila
  );
  assert.equal(sinDetalle.mensaje, "Detalle: Fila 6: la categoría no existe");
});

test("si no contestó la API no se afirma que la carga falló", () => {
  assert.equal(erroresDeLaApi({ rechazoDeLaApi: false, message: "Server error (502)" }, [2]), null);
  assert.equal(erroresDeLaApi({ message: "Failed to fetch" }, [2]), null);
});

test("un Excel guardado después de elegirlo pide volver a elegirlo", () => {
  const error = new DOMException("The requested file could not be read", "NotReadableError");
  assert.match(mensajeArchivoIlegible(error), /cambió desde que lo elegiste/);
});
