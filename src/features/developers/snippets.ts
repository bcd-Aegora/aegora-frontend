import type { PreflightBody } from "./buildPreflightRequest";

/** An example request for the quickstart. The key is a placeholder so no unique id renders on the server. */
export function sampleBody(agentId: string): PreflightBody {
  return {
    agentId,
    idempotencyKey: "pf_REPLACE_WITH_A_UNIQUE_ID",
    amountBaseUnits: "50000",
    asset: "USDC",
    network: "eip155:84532",
    providerId: "YOUR_PROVIDER_ID",
    category: "data",
    orderId: "YOUR_ORDER_ID",
  };
}

/** Wraps a value in single quotes for a POSIX shell, escaping embedded single quotes. */
function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

export function curlSnippet(body: PreflightBody, workspaceId: string): string {
  return [
    `curl -X POST "$AEGORA_API_URL/v1/preflight" \\`,
    `  -H "content-type: application/json" \\`,
    `  -H "x-workspace-id: ${workspaceId}" \\`,
    `  -H "authorization: Bearer $AEGORA_API_TOKEN" \\`,
    `  -d ${shellQuote(JSON.stringify(body, null, 2))}`,
  ].join("\n");
}

export function fetchSnippet(body: PreflightBody, workspaceId: string): string {
  return [
    "const response = await fetch(`${process.env.AEGORA_API_URL}/v1/preflight`, {",
    '  method: "POST",',
    "  headers: {",
    '    "content-type": "application/json",',
    `    "x-workspace-id": "${workspaceId}",`,
    '    authorization: `Bearer ${process.env.AEGORA_API_TOKEN}`,',
    "  },",
    `  body: JSON.stringify(${JSON.stringify(body, null, 2)}),`,
    "});",
    "const decision = await response.json();",
  ].join("\n");
}

/** Local-path install example for `@aegora/agent-sdk` (validate → preflight → settle on ALLOW). */
export function sdkSnippet(body: PreflightBody, workspaceId: string): string {
  return [
    `import {`,
    `  AegoraClient,`,
    `  DEMO_DEFAULTS,`,
    `  newIdempotencyKey,`,
    `  runGuardedPaymentIntent,`,
    `  safeForPrompt,`,
    `} from "@aegora/agent-sdk";`,
    ``,
    `const client = new AegoraClient({`,
    `  baseUrl: process.env.AEGORA_API_URL!,`,
    `  token: process.env.AEGORA_API_TOKEN!,`,
    `  workspaceId: "${workspaceId}",`,
    `});`,
    ``,
    `const result = await runGuardedPaymentIntent(client, {`,
    `  agentId: "${body.agentId}",`,
    `  providerId: "${body.providerId}",`,
    `  amountBaseUnits: "${body.amountBaseUnits}",`,
    `  asset: "${body.asset}",`,
    `  network: "${body.network}",`,
    `  category: ${body.category ? `"${body.category}"` : "undefined"},`,
    `  orderId: ${body.orderId ? `"${body.orderId}"` : "undefined"},`,
    `  idempotencyKey: newIdempotencyKey(),`,
    `});`,
    ``,
    `// Never paste tokens into an LLM prompt:`,
    `console.log(safeForPrompt(result.preflight));`,
  ].join("\n");
}
