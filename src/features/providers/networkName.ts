const NAMES: Record<string, string> = {
  "eip155:84532": "Base Sepolia",
  "eip155:8453": "Base",
  "eip155:1": "Ethereum",
};

/** "Base Sepolia (eip155:84532)" for a known CAIP-2 id; any other value is returned unchanged. */
export function formatNetwork(id: string): string {
  const trimmed = id.trim();
  const name = Object.hasOwn(NAMES, trimmed) ? NAMES[trimmed] : undefined;
  return name ? `${name} (${trimmed})` : id;
}
