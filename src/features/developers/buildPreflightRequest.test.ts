import assert from "node:assert/strict";
import test from "node:test";
import { buildPreflightRequest, type PreflightForm } from "./buildPreflightRequest";

const valid: PreflightForm = {
  agentId: "agt_1",
  providerId: "prov_weather",
  amountBaseUnits: "50000",
  asset: "USDC",
  network: "eip155:84532",
  category: "data",
  orderId: "",
};

test("a valid form becomes the request body with the given idempotency key", () => {
  const result = buildPreflightRequest(valid, "pf_abc");
  assert.deepEqual(result, {
    ok: true,
    body: {
      agentId: "agt_1",
      idempotencyKey: "pf_abc",
      amountBaseUnits: "50000",
      asset: "USDC",
      network: "eip155:84532",
      providerId: "prov_weather",
      category: "data",
    },
  });
});

test("fields are trimmed and an empty category is omitted", () => {
  const result = buildPreflightRequest(
    { ...valid, asset: " USDC ", network: " eip155:84532 ", amountBaseUnits: " 50000 ", category: "   " },
    "pf_abc",
  );
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.body.asset, "USDC");
    assert.equal(result.body.network, "eip155:84532");
    assert.equal(result.body.amountBaseUnits, "50000");
    assert.equal("category" in result.body, false);
  }
});

test("an order ID is trimmed and sent, and a blank one is omitted", () => {
  const sent = buildPreflightRequest({ ...valid, orderId: " order-1042 " }, "pf_abc");
  assert.equal(sent.ok, true);
  if (sent.ok) assert.equal(sent.body.orderId, "order-1042");

  const blank = buildPreflightRequest({ ...valid, orderId: "   " }, "pf_abc");
  assert.equal(blank.ok, true);
  if (blank.ok) assert.equal("orderId" in blank.body, false);
});

test("an order ID longer than 128 characters is rejected", () => {
  assert.equal(buildPreflightRequest({ ...valid, orderId: "a".repeat(128) }, "pf_abc").ok, true);
  const result = buildPreflightRequest({ ...valid, orderId: "a".repeat(129) }, "pf_abc");
  assert.equal(result.ok, false);
  if (!result.ok) assert.deepEqual(Object.keys(result.errors), ["orderId"]);
});

test("each missing required field is reported by name", () => {
  const result = buildPreflightRequest(
    { agentId: "", providerId: "", amountBaseUnits: "", asset: "", network: "", category: "", orderId: "" },
    "pf_abc",
  );
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.deepEqual(Object.keys(result.errors).sort(), ["agentId", "amountBaseUnits", "asset", "network", "providerId"]);
  }
});

test("the amount must be a positive whole number with no leading zeros", () => {
  for (const bad of ["0", "-5", "1.5", "007", "abc", "1e5", "12 000"]) {
    const result = buildPreflightRequest({ ...valid, amountBaseUnits: bad }, "pf_abc");
    assert.equal(result.ok, false, `expected ${JSON.stringify(bad)} to be rejected`);
    if (!result.ok) assert.deepEqual(Object.keys(result.errors), ["amountBaseUnits"]);
  }
  const big = buildPreflightRequest({ ...valid, amountBaseUnits: "123456789012345678901234567890" }, "pf_abc");
  assert.equal(big.ok, true);
});

test("a blank idempotency key is refused so a request is never sent without one", () => {
  const result = buildPreflightRequest(valid, "");
  assert.equal(result.ok, false);
});
