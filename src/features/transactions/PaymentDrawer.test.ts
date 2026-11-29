import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ApiClient } from "@/lib/api/client";
import { UNKNOWN_SETTLEMENT_NOTICE } from "./journeyState";
import { PaymentDrawer } from "./PaymentDrawer";
import type { Transaction } from "./types";

const unknownSettlement: Transaction = {
  id: "txn_unknown",
  correlationId: "cor_unknown",
  requestedAt: "2026-11-29T10:00:00.000Z",
  agentName: "ResearchBot",
  paymentRequestId: "prq_unknown",
  providerName: "Weather",
  providerVerified: true,
  serviceName: "Forecast",
  amount: "5.00",
  asset: "USDC",
  network: "Base Sepolia",
  decision: "ALLOW",
  reasonCodes: [],
  policyVersion: 3,
  outcome: "UNKNOWN_SETTLEMENT",
  riskNote: "",
  requestHash: "request_hash",
};

test("unknown settlement warning stays above the live audit timeline", () => {
  const html = renderToStaticMarkup(
    createElement(PaymentDrawer, {
      tx: unknownSettlement,
      api: new ApiClient(),
      live: true,
      onClose: () => undefined,
    }),
  );

  assert.match(html, new RegExp(UNKNOWN_SETTLEMENT_NOTICE.title));
  assert.match(html, /funds may or may not have moved/);
  assert.ok(
    html.indexOf(UNKNOWN_SETTLEMENT_NOTICE.title) < html.indexOf("Audit timeline"),
    "the uncertainty warning should appear before live audit details",
  );
});
