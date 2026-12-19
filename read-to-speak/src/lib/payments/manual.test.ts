import assert from "node:assert/strict";
import { test } from "node:test";
import { whatsappNumber, whatsappOrderLink } from "./manual";

test("whatsappNumber accepts international numbers in any common spelling", () => {
  assert.equal(whatsappNumber({ WHATSAPP_NUMBER: "966512345678" }), "966512345678");
  assert.equal(whatsappNumber({ WHATSAPP_NUMBER: "+966 51 234 5678" }), "966512345678");
  assert.equal(whatsappNumber({ WHATSAPP_NUMBER: "00966512345678" }), "966512345678");
});

test("whatsappNumber turns a local Saudi mobile into the international form", () => {
  assert.equal(whatsappNumber({ WHATSAPP_NUMBER: "0512345678" }), "966512345678");
  assert.equal(whatsappNumber({ WHATSAPP_NUMBER: "051 234 5678" }), "966512345678");
  assert.equal(whatsappNumber({ WHATSAPP_NUMBER: "512345678" }), "966512345678");
});

test("whatsappNumber drops a trunk zero written after the country code", () => {
  assert.equal(whatsappNumber({ WHATSAPP_NUMBER: "+966 0512345678" }), "966512345678");
  assert.equal(whatsappNumber({ WHATSAPP_NUMBER: "009660512345678" }), "966512345678");
});

test("whatsappNumber is null when unset or not a phone number", () => {
  assert.equal(whatsappNumber({}), null);
  assert.equal(whatsappNumber({ WHATSAPP_NUMBER: "" }), null);
  assert.equal(whatsappNumber({ WHATSAPP_NUMBER: "12345" }), null);
  assert.equal(whatsappNumber({ WHATSAPP_NUMBER: "https://evil.example" }), null);
});

test("whatsappOrderLink names the product and price in the message", () => {
  const link = new URL(whatsappOrderLink("966512345678", "level-B1", {}));
  assert.equal(link.origin + link.pathname, "https://wa.me/966512345678");
  const text = link.searchParams.get("text") ?? "";
  assert.match(text, /المستوى B1/);
  assert.match(text, /١٤٩/);
});
