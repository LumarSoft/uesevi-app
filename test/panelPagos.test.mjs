// "Al día" y deuda de otros años en el Panel de Pagos
// (src/modules/Admin/PanelPagos/helpers.ts).
import test from "node:test";
import assert from "node:assert/strict";
import {
  detalleDeudaOtrosAnios,
  estaAlDia,
  textoDeudaOtrosAnios,
  tienePendientes,
  tieneSinDdjj,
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
