import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyServiceUpdate, mapCatalogToServices } from "./mapCatalog";

const provider = {
  id: "p1",
  workspaceId: "ws",
  name: "Acme Data",
  status: "ACTIVE" as const,
  verified: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const row = {
  id: "s1",
  workspaceId: "ws",
  providerId: "p1",
  externalKey: "prov_demo",
  name: "Market snapshot",
  payTo: "0x00000000000000000000000000000000000000a1",
  endpointUrl: null,
  maxPriceBaseUnits: null,
  network: "eip155:84532",
  category: "data" as string | null,
  status: "ACTIVE" as const,
  settledCount: 9,
  failedCount: 1,
  lastOutcomeAt: "2026-01-02T00:00:00.000Z",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("category on catalog rows", () => {
  it("keeps the raw category beside the display one", () => {
    const [service] = mapCatalogToServices([provider], [row]);
    assert.equal(service?.category, "Data");
    assert.equal(service?.categoryRaw, "data");
  });

  it("keeps null when the service has no category", () => {
    const [service] = mapCatalogToServices([provider], [{ ...row, category: null }]);
    assert.equal(service?.category, "General");
    assert.equal(service?.categoryRaw, null);
  });
});

describe("applyServiceUpdate", () => {
  it("takes only name and category from the response and keeps the metrics", () => {
    const [service] = mapCatalogToServices([provider], [row]);
    assert.ok(service);
    // The PATCH response carries no metrics (settledCount is 0), so it must not overwrite the success rate.
    const next = applyServiceUpdate(service, {
      ...row,
      name: "Research feed",
      category: "research",
      settledCount: 0,
      failedCount: 0,
    });
    assert.equal(next.name, "Research feed");
    assert.equal(next.category, "Research");
    assert.equal(next.categoryRaw, "research");
    assert.equal(next.successRate, service.successRate);
    assert.equal(next.payTo, service.payTo);
    assert.equal(next.allowed, service.allowed);
  });

  it("shows General when the category was cleared", () => {
    const [service] = mapCatalogToServices([provider], [row]);
    assert.ok(service);
    const next = applyServiceUpdate(service, { ...row, category: null });
    assert.equal(next.category, "General");
    assert.equal(next.categoryRaw, null);
  });
});
