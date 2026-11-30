export type PreflightForm = {
  agentId: string;
  providerId: string;
  amountBaseUnits: string;
  asset: string;
  network: string;
  category: string;
  orderId: string;
};

export type PreflightBody = {
  agentId: string;
  idempotencyKey: string;
  amountBaseUnits: string;
  asset: string;
  network: string;
  providerId: string;
  category?: string;
  orderId?: string;
};

export type PreflightFieldErrors = Partial<Record<keyof PreflightForm, string>>;

export type BuildResult =
  | { ok: true; body: PreflightBody }
  | { ok: false; errors: PreflightFieldErrors };

/**
 * Turns the console form into the POST /v1/preflight body. Format checks only (the backend owns
 * every financial rule). A blank idempotency key is refused here so a request is never sent
 * without one.
 */
export function buildPreflightRequest(form: PreflightForm, idempotencyKey: string): BuildResult {
  const errors: PreflightFieldErrors = {};
  const agentId = form.agentId.trim();
  const providerId = form.providerId.trim();
  const amountBaseUnits = form.amountBaseUnits.trim();
  const asset = form.asset.trim();
  const network = form.network.trim();
  const category = form.category.trim();
  const orderId = form.orderId.trim();

  if (!agentId) errors.agentId = "Choose an agent.";
  if (!providerId) errors.providerId = "Choose a provider.";
  if (!/^[1-9]\d*$/.test(amountBaseUnits)) {
    errors.amountBaseUnits = "Enter a whole number of base units greater than zero, with no leading zeros. For example 50000.";
  }
  if (!asset) errors.asset = "Enter an asset, for example USDC.";
  if (!network) errors.network = "Enter a network, for example eip155:84532.";
  if (orderId.length > 128) errors.orderId = "Use 128 characters or fewer.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  if (!idempotencyKey.trim()) {
    return { ok: false, errors: { agentId: "The request key is not ready yet. Try again in a moment." } };
  }

  return {
    ok: true,
    body: {
      agentId,
      idempotencyKey,
      amountBaseUnits,
      asset,
      network,
      providerId,
      ...(category ? { category } : {}),
      ...(orderId ? { orderId } : {}),
    },
  };
}
