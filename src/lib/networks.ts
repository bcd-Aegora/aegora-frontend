/** CAIP-2 ids used by the API ↔ short labels shown in the console. */

const LABELS: Record<string, string> = {
  "eip155:84532": "Base Sepolia",
  "eip155:8453": "Base",
  "eip155:1": "Ethereum",
};

const IDS: Record<string, string> = {
  "Base Sepolia": "eip155:84532",
  Base: "eip155:8453",
  Ethereum: "eip155:1",
};

export function networkLabel(idOrLabel: string): string {
  return LABELS[idOrLabel] ?? idOrLabel;
}

export function networkId(idOrLabel: string): string {
  return IDS[idOrLabel] ?? idOrLabel;
}
