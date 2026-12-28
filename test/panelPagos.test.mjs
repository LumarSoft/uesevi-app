// "Al día" y deuda de otros años en el Panel de Pagos
// (src/modules/Admin/PanelPagos/helpers.ts).
import test from "node:test";
import assert from "node:assert/strict";
import {
  controlarFechaPago,
  detalleDeudaOtrosAnios,
  estaAlDia,
  textoDeudaOtrosAnios,
  tienePendientes,
  tieneSinDdjj,
  totalDelPago,
} from "../src/modules/Admin/PanelPagos/helpers.ts";

const fila = (extra = {}) => ({ meses_pendientes: 0, meses_sin_ddjj: 0, deuda_otros_anios: [], ...extra });
const debe = (year, pendientes, sin_ddjj) => ({ year, pendientes, sin_ddjj });

test("sin nada pendiente en ningún año está al día", () => {
  assert.equal(estaAlDia(fila()), true);
  // Una API anterior no manda los campos nuevos.
  assert.equal(estaAlDia({ meses_pendientes: 0 }), true);
});

test("no está al día si debe algo de otro año, y los filtros la encuentran", () => {
  const impaga = fila({ deuda_otros_anios: [debe(2026, 4, 0)] });
  assert.equal(estaAlDia(impaga), false);
  assert.equal(tienePendientes(impaga), true);
  assert.equal(tieneSinDdjj(impaga), false);

  const sinPresentar = fila({ deuda_otros_anios: [debe(2026, 0, 2)] });
  assert.equal(estaAlDia(sinPresentar), false);
  assert.equal(tienePendientes(sinPresentar), false);
  assert.equal(tieneSinDdjj(sinPresentar), true);
});

test("la deuda del año elegido sigue contando igual", () => {
  assert.equal(estaAlDia(fila({ meses_pendientes: 1 })), false);
  assert.equal(estaAlDia(fila({ meses_sin_ddjj: 1 })), false);
});

test("textos", () => {
  const deuda = [debe(2025, 1, 0), debe(2026, 3, 2)];
  assert.equal(textoDeudaOtrosAnios([debe(2026, 1, 0)]), "Debe 2026");
  assert.equal(textoDeudaOtrosAnios(deuda), "Debe 2025 y 2026");
  assert.equal(detalleDeudaOtrosAnios(deuda), "2025: 1 sin pagar\n2026: 3 sin pagar y 2 sin DDJJ");
});

test("el total del pago suma los aportes, o lo declarado si no hay desglose", () => {
  const cero = { fas: 0, solidario: 0, sindical: 0 };
  const aportes = { fas: 100, solidario: 200, sindical: 300 };
  const conDesglose = { ...aportes, subtotal: 600 };
  assert.equal(totalDelPago(conDesglose, aportes, 50), 650);
  // Aportes puestos en 0 a mano: se respeta, no vuelve lo declarado.
  assert.equal(totalDelPago(conDesglose, cero, 50), 50);
  // DDJJ vieja sin desglose: antes mostraba sólo el interés.
  const sinDesglose = { ...cero, subtotal: 100000 };
  assert.equal(totalDelPago(sinDesglose, cero, 5000), 105000);
  assert.equal(totalDelPago(sinDesglose, aportes, 0), 600);
  assert.equal(totalDelPago(null, cero, 0), 0);
});

test("fecha de pago: el año a medio escribir es un error y no se puede guardar", () => {
  const control = (fecha) => controlarFechaPago(fecha, 11, 2026, "2026-12-28");
  for (const fecha of ["0026-12-01", "0202-12-01", "1926-12-01", "20226-12-01"]) {
    assert.ok(control(fecha).error, fecha);
  }
  // Sin fecha se puede guardar el ajuste.
  for (const fecha of ["", "2026-12-01", "2026-11-01", "2026-12-28"]) {
    assert.deepEqual(control(fecha), {}, fecha);
  }
});

test("fecha de pago: anterior al mes declarado o futura avisa, pero deja guardar", () => {
  const control = (fecha) => controlarFechaPago(fecha, 10, 2026, "2026-11-30");
  assert.match(control("2023-11-10").aviso, /anterior a octubre de 2026/);
  assert.match(control("2026-09-30").aviso, /anterior a octubre de 2026/);
  assert.match(control("2026-12-01").aviso, /todavía no llegó/);
  for (const fecha of ["2023-11-10", "2026-12-01"]) assert.equal(control(fecha).error, undefined);
});
