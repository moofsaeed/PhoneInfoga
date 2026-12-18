import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_PRICES, parseProduct, planAfter, priceHalalas, vatIncluded } from "./products";

test("prices come from the environment, with safe defaults", () => {
  assert.equal(priceHalalas("level-B1", {}), DEFAULT_PRICES.level);
  assert.equal(priceHalalas("series", { PRICE_SERIES_HALALAS: "49900" }), 49900);
  const quiet = console.error;
  console.error = () => {};
  try {
    assert.equal(priceHalalas("level-A2", { PRICE_LEVEL_HALALAS: "99.5" }), DEFAULT_PRICES.level);
    assert.equal(priceHalalas("level-A2", { PRICE_LEVEL_HALALAS: "50" }), DEFAULT_PRICES.level);
  } finally {
    console.error = quiet;
  }
});

test("VAT included in a VAT-inclusive price", () => {
  assert.equal(vatIncluded(11500, 15), 1500);
  assert.equal(vatIncluded(14900, 15), 1943);
});

test("products and plans", () => {
  assert.equal(parseProduct("level-B2+"), "level-B2+");
  assert.equal(parseProduct("level-Z9"), null);
  assert.equal(planAfter("free", "level-A2"), "level");
  assert.equal(planAfter("series", "level-A2"), "series");
  assert.equal(planAfter("level", "series"), "series");
});
