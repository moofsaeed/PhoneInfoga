import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeCode } from "./auth-code";

test("normalizeCode keeps ASCII digits and drops spaces and dashes", () => {
  assert.equal(normalizeCode(" 123 456 "), "123456");
  assert.equal(normalizeCode("123-456"), "123456");
});

test("normalizeCode turns Arabic-Indic and Persian digits into 0-9", () => {
  assert.equal(normalizeCode("١٢٣٤٥٦"), "123456");
  assert.equal(normalizeCode("۰۹۸۷۶۵"), "098765");
});
