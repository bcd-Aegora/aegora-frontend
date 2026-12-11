import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_APPROVERS,
  approvalRule,
  approverChanges,
  describeChainSync,
  parseApproverAddresses,
  parseThreshold,
} from "./approverSet";

const A = "0x00000000000000000000000000000000000000a1";
const B = "0x00000000000000000000000000000000000000b2";
const C = "0x00000000000000000000000000000000000000c3";

function addressAt(index: number): string {
  return `0x${(index + 1).toString(16).padStart(40, "0")}`;
}

test("parses one address per line, comma or semicolon, keeping the order typed", () => {
  assert.deepEqual(parseApproverAddresses(`${B}\n${A}, ${C};`), {
    ok: true,
    addresses: [B, A, C],
  });
});

test("refuses an empty list", () => {
  assert.deepEqual(parseApproverAddresses("  \n , ;"), {
    ok: false,
    error: "Add at least one approver address.",
  });
});

test("names the first value that is not an address", () => {
  const result = parseApproverAddresses(`${A} not-an-address`);
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.match(result.error, /"not-an-address" is not an Ethereum address/);
  }
});

test("rejects a 39-hex-character address", () => {
  const short = `0x${"a".repeat(39)}`;
  assert.equal(parseApproverAddresses(short).ok, false);
});

test("treats the same address in another letter case as a duplicate", () => {
  const result = parseApproverAddresses(`${A}\n${A.toUpperCase().replace("0X", "0x")}`);
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.match(result.error, /is listed more than once/);
  }
});

test(`accepts up to ${MAX_APPROVERS} approvers and refuses one more`, () => {
  const sixteen = Array.from({ length: MAX_APPROVERS }, (_, index) => addressAt(index));
  assert.equal(parseApproverAddresses(sixteen.join("\n")).ok, true);

  const seventeen = [...sixteen, addressAt(MAX_APPROVERS)];
  const result = parseApproverAddresses(seventeen.join("\n"));
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.match(result.error, new RegExp(`at most ${MAX_APPROVERS} approvers`));
  }
});

test("a threshold must be a whole number from 1 to the approver count", () => {
  assert.deepEqual(parseThreshold("2", 3), { ok: true, threshold: 2 });
  assert.deepEqual(parseThreshold(" 3 ", 3), { ok: true, threshold: 3 });

  for (const bad of ["0", "4", "-1", "1.5", "", "two", "1e1"]) {
    const result = parseThreshold(bad, 3);
    assert.equal(result.ok, false, `expected "${bad}" to be refused`);
  }
});

test("counts approvers added and removed, ignoring letter case", () => {
  assert.deepEqual(approverChanges([A, B], [A.toUpperCase().replace("0X", "0x"), C]), {
    added: 1,
    removed: 1,
  });
  assert.deepEqual(approverChanges([], [A, B]), { added: 2, removed: 0 });
  assert.deepEqual(approverChanges([A], []), { added: 0, removed: 1 });
});

test("states the signing rule in the singular and the plural", () => {
  assert.equal(
    approvalRule(1, 1),
    "Each payment held for review needs 1 of these 1 approver to sign before it can settle.",
  );
  assert.equal(
    approvalRule(2, 3),
    "Each payment held for review needs 2 of these 3 approvers to sign before it can settle.",
  );
});

test("every chain sync status has its own plain-language copy", () => {
  const statuses = ["PENDING", "PROCESSING", "SUCCEEDED", "FAILED", "SUPERSEDED", "SKIPPED"];
  const titles = new Set(statuses.map((status) => describeChainSync(status).title));
  assert.equal(titles.size, statuses.length);
  assert.equal(describeChainSync("SUCCEEDED").tone, "success");
  assert.equal(describeChainSync("FAILED").tone, "danger");
});

test("an unrecognised chain sync status is reported as unknown, not as success", () => {
  const copy = describeChainSync("SOMETHING_NEW");
  assert.equal(copy.tone, "neutral");
  assert.match(copy.title, /unknown/);
});
