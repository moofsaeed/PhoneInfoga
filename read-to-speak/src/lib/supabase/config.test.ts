import assert from "node:assert/strict";
import { test } from "node:test";
import { safeNextPath } from "./config";

test("keeps same-site paths with query and hash", () => {
  assert.equal(safeNextPath("/lesson/a2-1?x=1#top"), "/lesson/a2-1?x=1#top");
  assert.equal(safeNextPath("/me"), "/me");
});

test("refuses anything that could leave the site", () => {
  for (const bad of ["//evil.com", "/\\evil.com", "/%09/evil.com", "/\t/evil.com", "https://evil.com", "evil.com", "", null, undefined]) {
    const out = safeNextPath(bad as string | null | undefined, "/");
    assert.ok(out === "/" || (out.startsWith("/") && !out.startsWith("//")), `unsafe result for ${String(bad)}: ${out}`);
    assert.ok(!new URL(out, "https://site.example").host.includes("evil"), `left the site for ${String(bad)}`);
  }
  assert.equal(safeNextPath("//evil.com"), "/");
});
