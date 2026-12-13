import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapCatalogToServices } from "./mapCatalog";

describe("mapCatalogToServices", () => {
  it("joins provider verification and maps ACTIVE to allowed", () => {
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
          settledCount: 9,
          failedCount: 1,
          lastOutcomeAt: "2026-01-02T00:00:00.000Z",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    );

    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.providerName, "Acme Data");
    assert.equal(rows[0]?.verification, "VERIFIED");
    assert.equal(rows[0]?.allowed, true);
    assert.equal(rows[0]?.network, "Base Sepolia");
    assert.equal(rows[0]?.externalKey, "prov_demo");
    assert.equal(rows[0]?.successRate, "90.0%");
  });
});
