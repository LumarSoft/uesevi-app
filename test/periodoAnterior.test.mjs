// Mes que se le ofrece a una empresa en su primera carga
// (src/shared/utils/periodoAnterior.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { periodoAnterior } from "../src/shared/utils/periodoAnterior.ts";

test("los 730 días de 2026 y 2027 dan siempre el mes anterior", () => {
  for (let d = new Date(2026, 0, 1); d.getFullYear() < 2028; d.setDate(d.getDate() + 1)) {
    const { month, year } = periodoAnterior(d);
    const diferencia = d.getFullYear() * 12 + d.getMonth() - (year * 12 + month - 1);
    assert.equal(diferencia, 1, d.toDateString());
  }
});

test("el 31/12 ofrece noviembre y en enero, diciembre del año anterior", () => {
  assert.deepEqual(periodoAnterior(new Date(2026, 11, 31)), { month: 11, year: 2026 });
  assert.deepEqual(periodoAnterior(new Date(2027, 0, 31)), { month: 12, year: 2026 });
});
