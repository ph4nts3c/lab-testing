// PLANTILLA DEL ESTUDIANTE. Complete las Partes B y C.
// Use `npm run mutation` para medir su avance.
import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { calcularTotal } from "../src/pedido.js";

// ---------- Parte B: ejemplos con valores exactos ----------
describe("Parte B: ejemplos exactos", () => {
  it.todo("sin descuentos: subtotal 50000 -> total exacto");
  it.todo("justo en el umbral de 100000");
  it.todo("cliente frecuente: total exacto");
  it.todo("cupón PROMO10: total exacto");
  it.todo("descuentos acumulados que activan el tope de 20%");
});

// ---------- Parte C: propiedades (fast-check) ----------
const subtotalArb = fc.oneof(
  fc.constantFrom(0, 99999, 100000, 100001),
  fc.integer({ min: 0, max: 5_000_000 })
);
const clienteArb = fc.constantFrom("normal", "frecuente");
const cuponArb = fc.constantFrom(undefined, "", "PROMO10", "INVALIDO");

describe("Parte C: propiedades", () => {
  it("el total nunca es negativo ni supera subtotal + IVA", () => {
    fc.assert(
      fc.property(subtotalArb, clienteArb, cuponArb, (subtotal, cliente, cupon) => {
        const total = calcularTotal({ subtotal, cliente, cupon });
        expect(total).toBeGreaterThanOrEqual(0);
        expect(total).toBeLessThanOrEqual(Math.round(subtotal * 1.13));
      })
    );
  });
  it("el descuento máximo es 20%", () => {
    fc.assert(
      fc.property(subtotalArb, clienteArb, cuponArb, (subtotal, cliente, cupon) => {
        const total = calcularTotal({ subtotal, cliente, cupon });
        expect(total).toBeGreaterThanOrEqual(Math.round(subtotal * 0.8 * 1.13));
      })
    );
  });
  it("solo PROMO10 reduce el total y nunca lo aumenta", () => {
    fc.assert(
      fc.property(
        subtotalArb,
        clienteArb,
        fc.constantFrom("", "INVALIDO"),
        (subtotal, cliente, cuponInvalido) => {
          const sinCupon = calcularTotal({ subtotal, cliente });
          const conCupon = calcularTotal({ subtotal, cliente, cupon: "PROMO10" });
          expect(calcularTotal({ subtotal, cliente, cupon: cuponInvalido })).toBe(sinCupon);
          expect(conCupon).toBeLessThanOrEqual(sinCupon);
          if (subtotal >= 20) expect(conCupon).toBeLessThan(sinCupon);
        }
      ),
      { examples: [[100000, "normal", ""]] }
    );
  });
  it("el cliente frecuente paga estrictamente menos desde 20 colones sin cupón", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 20, max: 5_000_000 }),
        (subtotal) => {
          const normal = calcularTotal({ subtotal, cliente: "normal" });
          const frecuente = calcularTotal({ subtotal, cliente: "frecuente" });
          expect(frecuente).toBeLessThan(normal);
        }
      )
    );
  });
  it("aplica el descuento por monto alto desde 100000", () => {
    fc.assert(
      fc.property(subtotalArb, (subtotal) => {
        const total = calcularTotal({ subtotal, cliente: "normal" });
        const precioConIVA = subtotal >= 100000 ? subtotal * 0.9 * 1.13 : subtotal * 1.13;
        expect(total).toBe(Math.round(precioConIVA));
      }),
      { examples: [[99999], [100000], [100001]] }
    );
  });
  it("un subtotal negativo siempre lanza RangeError", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -5_000_000, max: -1 }),
        clienteArb,
        cuponArb,
        (subtotal, cliente, cupon) => {
          expect(() => calcularTotal({ subtotal, cliente, cupon })).toThrow(RangeError);
        }
      )
    );
  });
});
