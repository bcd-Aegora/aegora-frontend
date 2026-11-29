export type ProviderDraftErrors = { name?: string };
export type ServiceDraftErrors = Partial<
  Record<"providerId" | "externalKey" | "name" | "payTo" | "network" | "category" | "endpoint" | "price", string>
>;

const EVM_ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const EXTERNAL_KEY = /^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/;
const CAIP2 = /^[-a-z0-9]{3,8}:[-_a-zA-Z0-9]{1,32}$/;

function nameError(value: string, what: string): string | undefined {
  const length = value.trim().length;
  if (length < 2) return `Enter a ${what} of at least 2 characters.`;
  if (length > 80) return `Keep the ${what} to 80 characters or fewer.`;
  return undefined;
}

function categoryError(value: string): string | undefined {
  return value.trim().length > 64 ? "Keep the category to 64 characters or fewer." : undefined;
}

export type ServiceEditErrors = Partial<Record<"name" | "category", string>>;

/** Format checks for editing a service: only name and category can change. The backend owns every real rule. */
export function validateServiceEdit(draft: { name: string; category: string }): ServiceEditErrors {
  const errors: ServiceEditErrors = {};
  const name = nameError(draft.name, "service name");
  if (name) errors.name = name;
  const category = categoryError(draft.category);
  if (category) errors.category = category;
  return errors;
}

/** Format checks only: the backend owns every real rule. */
export function validateProviderDraft(draft: { name: string }): ProviderDraftErrors {
  const name = nameError(draft.name, "provider name");
  return name ? { name } : {};
}

export function validateServiceDraft(draft: {
  providerId: string;
  externalKey: string;
  name: string;
  payTo: string;
  network: string;
  category?: string;
  endpoint?: string;
  price?: string;
}, options: { requireCommerceDetails?: boolean } = {}): ServiceDraftErrors {
  const errors: ServiceDraftErrors = {};
  if (!draft.providerId.trim()) errors.providerId = "Choose a provider.";
  if (!EXTERNAL_KEY.test(draft.externalKey.trim())) {
    errors.externalKey =
      "Use 2 to 64 letters, digits, dashes or underscores, starting with a letter or digit.";
  }
  const name = nameError(draft.name, "service name");
  if (name) errors.name = name;
  if (!EVM_ADDRESS.test(draft.payTo.trim())) {
    errors.payTo = "Enter the full address: 0x followed by 40 hexadecimal characters.";
  }
  if (!CAIP2.test(draft.network.trim())) {
    errors.network = "Use a network id like eip155:84532 (namespace, a colon, then the reference).";
  }
  const category = categoryError(draft.category ?? "");
  if (category) errors.category = category;
  const endpoint = (draft.endpoint ?? "").trim();
  if (options.requireCommerceDetails || endpoint) {
    try {
      const url = new URL(endpoint);
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Bad scheme");
    } catch {
      errors.endpoint = "Enter a valid http:// or https:// API endpoint.";
    }
  }
  const price = (draft.price ?? "").trim();
  if (options.requireCommerceDetails || price) {
    if (!/^(?:0|[1-9]\d*)(?:\.\d{1,6})?$/.test(price) || Number(price) <= 0) {
      errors.price = "Enter a positive USDC amount with at most 6 decimal places.";
    }
  }
  return errors;
}
