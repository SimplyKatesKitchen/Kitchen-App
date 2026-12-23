import { capacity, pacificStart } from "../src/lib/capacity.ts";
import assert from "node:assert/strict";
for (const [utc, expected] of [
  ["2026-07-03T06:59Z", "2026-07-02T07:00Z"],
  ["2026-12-23T08:02Z", "2026-12-23T08:00Z"],
  ["2026-03-08T20:00Z", "2026-03-08T08:00Z"],
  ["2026-11-01T21:00Z", "2026-11-01T07:00Z"],
]) {
  assert.equal(pacificStart(new Date(utc)).getTime(), Date.parse(expected));
}
assert(!capacity(15999, 20000).warning);
assert(capacity(16000, 20000).warning);
console.log("Usage thresholds and Pacific day boundaries passed");
