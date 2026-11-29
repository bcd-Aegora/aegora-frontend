import assert from "node:assert/strict";
import test from "node:test";
import { validateProviderDraft, validateServiceDraft } from "./validateServiceDraft";

const valid = {
  providerId: "prov_1",
  externalKey: "prov_orbital_search-1",
  name: "Deep search",
  payTo: "0x00000000000000000000000000000000000000a1",
  network: "eip155:84532",
};

test("a valid service draft has no errors", () => {
  assert.deepEqual(validateServiceDraft(valid), {});
});

test("the pay-to address must be 0x plus 40 hex characters", () => {
  for (const bad of ["", "0x", "0x123", "00000000000000000000000000000000000000a1", "0xZZ00000000000000000000000000000000000a1", `${valid.payTo}00`, " 0x00000000000000000000000000000000000000a1x"]) {
    const errors = validateServiceDraft({ ...valid, payTo: bad });
    assert.deepEqual(Object.keys(errors), ["payTo"], `expected ${JSON.stringify(bad)} to be rejected`);
  }
  assert.deepEqual(validateServiceDraft({ ...valid, payTo: `  ${valid.payTo}  ` }), {});
  assert.deepEqual(validateServiceDraft({ ...valid, payTo: "0xAbCdEf0000000000000000000000000000000001" }), {});
});

test("the external key is 2 to 64 safe characters", () => {
  for (const bad of ["", "a", "has space", "bad/char", "has.dot", "-leading", "é".repeat(3), "a".repeat(65)]) {
    assert.deepEqual(Object.keys(validateServiceDraft({ ...valid, externalKey: bad })), ["externalKey"], JSON.stringify(bad));
  }
  assert.deepEqual(validateServiceDraft({ ...valid, externalKey: "a".repeat(64) }), {});
});

test("the network must look like a CAIP-2 id", () => {
  for (const bad of ["", "84532", "eip155", "eip155:", ":84532", "eip 155:1", "eip155:84 532"]) {
    assert.deepEqual(Object.keys(validateServiceDraft({ ...valid, network: bad })), ["network"], JSON.stringify(bad));
  }
  assert.deepEqual(validateServiceDraft({ ...valid, network: "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp" }), {});
});

test("the service name is 2 to 80 characters after trimming, and a provider is required", () => {
  assert.deepEqual(Object.keys(validateServiceDraft({ ...valid, name: " a " })), ["name"]);
  assert.deepEqual(Object.keys(validateServiceDraft({ ...valid, name: "x".repeat(81) })), ["name"]);
  assert.deepEqual(Object.keys(validateServiceDraft({ ...valid, providerId: "" })), ["providerId"]);
});

test("several problems are all reported at once", () => {
  const errors = validateServiceDraft({ providerId: "", externalKey: "", name: "", payTo: "", network: "" });
  assert.deepEqual(Object.keys(errors).sort(), ["externalKey", "name", "network", "payTo", "providerId"]);
});

test("the category is capped at 64 characters", () => {
  assert.deepEqual(validateServiceDraft({ ...valid, category: "c".repeat(64) }), {});
  assert.deepEqual(Object.keys(validateServiceDraft({ ...valid, category: "c".repeat(65) })), ["category"]);
});

test("a provider name is 2 to 80 characters after trimming", () => {
  assert.deepEqual(validateProviderDraft({ name: "Orbital Search" }), {});
  assert.deepEqual(Object.keys(validateProviderDraft({ name: " a " })), ["name"]);
  assert.deepEqual(Object.keys(validateProviderDraft({ name: "x".repeat(81) })), ["name"]);
  assert.deepEqual(validateProviderDraft({ name: "ab" }), {});
  assert.deepEqual(validateProviderDraft({ name: "x".repeat(80) }), {});
});


test("demo service requires an endpoint and a price", () => {
  const errors = validateServiceDraft(valid, { requireCommerceDetails: true });
  assert.deepEqual(Object.keys(errors).sort(), ["endpoint", "price"]);
});

test("demo service accepts a valid URL and USDC price", () => {
  const errors = validateServiceDraft({
    ...valid,
    endpoint: "https://api.example.com/stocks",
    price: "0.50",
  }, { requireCommerceDetails: true });
  assert.deepEqual(errors, {});
});

test("demo service rejects invalid URL and prices", () => {
  for (const endpoint of ["", "not a url", "ftp://example.com/data"]) {
    const errors = validateServiceDraft({ ...valid, endpoint, price: "0.50" }, { requireCommerceDetails: true });
    assert.ok(errors.endpoint);
  }
  for (const price of ["", "0", "-1", "abc", "1.1234567"]) {
    const errors = validateServiceDraft({ ...valid, endpoint: "http://localhost:4000/demo", price }, { requireCommerceDetails: true });
    assert.ok(errors.price);
  }
});
