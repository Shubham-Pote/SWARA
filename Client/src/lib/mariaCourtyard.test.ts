import { expect, test } from "bun:test";
import { courtyardWind } from "./mariaCourtyard";

test("the canopy starts before the cloth and the drip follows the gust", () => {
  expect(courtyardWind(0).gust).toBe(0);
  expect(courtyardWind(3.3).gust).toBeGreaterThan(0);
  expect(courtyardWind(3.3).cloth).toBe(0);
  expect(courtyardWind(5).cloth).toBeGreaterThan(.8);
  expect(courtyardWind(5).drip).toBeLessThan(0);
  const after = courtyardWind(7.8);
  expect(after.cloth).toBeCloseTo(0);
  expect(after.drip).toBeGreaterThan(0);
});
