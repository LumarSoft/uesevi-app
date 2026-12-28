import test from "node:test";
import assert from "node:assert/strict";
import {
  CLAVE_SALUDO,
  FIN_SALUDO,
  marcarSaludoVisto,
  saludoPendiente,
} from "../src/shared/utils/saludoAnioNuevo.ts";

const almacenFalso = (datos = {}) => ({
  datos,
  getItem: (clave) => datos[clave] ?? null,
  setItem: (clave, valor) => {
    datos[clave] = valor;
  },
});
const EN_FECHA = Date.parse("2026-12-31T22:00:00-03:00");

test("se muestra hasta que se cierra, una vez por navegador", () => {
  const almacen = almacenFalso();
  assert.equal(saludoPendiente(almacen, EN_FECHA), true);
  marcarSaludoVisto(almacen);
  assert.equal(almacen.datos[CLAVE_SALUDO], "visto");
  assert.equal(saludoPendiente(almacen, EN_FECHA), false);
});

test("se apaga solo al terminar el 10 de enero en Argentina", () => {
  assert.equal(saludoPendiente(almacenFalso(), Date.parse("2027-01-10T23:59:59-03:00")), true);
  assert.equal(saludoPendiente(almacenFalso(), FIN_SALUDO), false);
});

test("sin almacenamiento no aparece en cada carga", () => {
  const bloqueado = {
    getItem: () => {
      throw new Error("bloqueado");
    },
    setItem: () => {
      throw new Error("bloqueado");
    },
  };
  assert.equal(saludoPendiente(null, EN_FECHA), false);
  assert.equal(saludoPendiente(bloqueado, EN_FECHA), false);
  assert.doesNotThrow(() => marcarSaludoVisto(bloqueado));
});
