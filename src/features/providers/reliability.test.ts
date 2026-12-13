import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapCatalogToServices } from "./mapCatalog";
import { attachReliability, describeIncidents, hasHistory, successBarWidth } from "./reliability";
import type { ProviderReliability, Service } from "./types";

const service = (id: string, providerName: string): Service => ({
  id,
  providerName,
  verification: "VERIFIED",
  name: id,
  category: "Data",
  endpoint: "https://example.test",
  price: "1.00",
  asset: "USDC",
  network: "Base Sepolia",
  health: "HEALTHY",
  successRate: "99.0%",
  allowed: true,
  coveredByPolicy: true,
});

const acme: ProviderReliability = {
  providerName: "Acme Data",
  verification: "VERIFIED",
  health: "HEALTHY",
  successRate: "99.4%",
  medianResponse: "320 ms",
  paidRequests: 182,
  incidents: 0,
  lastChecked: "2026-11-04T10:00:00.000Z",
};

describe("attachReliability", () => {
  it("attaches the matching provider's reliability to every one of its services", () => {
    const rows = attachReliability([service("a", "Acme Data"), service("b", "Acme Data")], [acme]);
    assert.equal(rows[0]?.reliability, acme);
    assert.equal(rows[1]?.reliability, acme);
  });

  it("leaves reliability undefined for an unknown provider and does not mutate the input", () => {
    const input = [service("x", "Nobody")];
    const rows = attachReliability(input, [acme]);
    assert.equal(rows[0]?.reliability, undefined);
    assert.equal("reliability" in input[0]!, false);
  });

  it("is never set on live-mapped catalog rows", () => {
    const rows = mapCatalogToServices(
      [
        {
          id: "p1",
          workspaceId: "ws",
          name: "Acme Data",
          status: "ACTIVE",
          verified: true,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      [
        {
          id: "s1",
          workspaceId: "ws",
          providerId: "p1",
          externalKey: "prov_demo",
          name: "Market snapshot",
          payTo: "0x00000000000000000000000000000000000000a1",
          endpointUrl: null,
          maxPriceBaseUnits: null,
          network: "eip155:84532",
          category: "data",
          status: "ACTIVE",
          settledCount: 0,
          failedCount: 0,
          lastOutcomeAt: null,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    );
    assert.equal(rows[0]?.reliability, undefined);
  });
});

describe("hasHistory", () => {
  it("is false when there is no reliability record", () => {
    assert.equal(hasHistory(undefined), false);
  });
  it("is false for a provider that has never been paid", () => {
    assert.equal(hasHistory({ ...acme, paidRequests: 0 }), false);
  });
  it("is true once the provider has been paid at least once", () => {
    assert.equal(hasHistory(acme), true);
  });
});

describe("describeIncidents", () => {
  it("uses plain wording for zero, one and many", () => {
    assert.equal(describeIncidents(0), "No incidents recorded.");
    assert.equal(describeIncidents(1), "1 incident recorded.");
    assert.equal(describeIncidents(3), "3 incidents recorded.");
  });
});

describe("successBarWidth", () => {
  it("parses a percentage", () => {
    assert.equal(successBarWidth("99.4%"), 99.4);
  });
  it("clamps to 0-100", () => {
    assert.equal(successBarWidth("140%"), 100);
    assert.equal(successBarWidth("-5%"), 0);
  });
  it("is 0 when the rate is not a number", () => {
    assert.equal(successBarWidth("—"), 0);
  });
});
