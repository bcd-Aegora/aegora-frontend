export type Eip1193Provider = {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
};

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

export function getEthereumProvider(): Eip1193Provider | null {
  if (typeof window === "undefined") return null;
  return window.ethereum ?? null;
}

export async function requestAccounts(
  provider: Eip1193Provider,
): Promise<string[]> {
  const result = await provider.request({ method: "eth_requestAccounts" });
  if (!Array.isArray(result) || result.length === 0) {
    throw new Error("No Ethereum account returned by wallet.");
  }
  return result.map(String);
}

export async function personalSign(
  provider: Eip1193Provider,
  message: string,
  address: string,
): Promise<string> {
  const signature = await provider.request({
    method: "personal_sign",
    params: [message, address],
  });
  if (typeof signature !== "string" || !signature.startsWith("0x")) {
    throw new Error("Wallet did not return a valid signature.");
  }
  return signature;
}

export async function switchEthereumChain(
  provider: Eip1193Provider,
  chainId: number,
): Promise<void> {
  const hexChainId = `0x${chainId.toString(16)}`;
  await provider.request({
    method: "wallet_switchEthereumChain",
    params: [{ chainId: hexChainId }],
  });
}

export async function signTypedDataV4(
  provider: Eip1193Provider,
  address: string,
  typedData: unknown,
): Promise<string> {
  const payload =
    typeof typedData === "string" ? typedData : JSON.stringify(typedData);
  const signature = await provider.request({
    method: "eth_signTypedData_v4",
    params: [address, payload],
  });
  if (typeof signature !== "string" || !signature.startsWith("0x")) {
    throw new Error("Wallet did not return a valid typed-data signature.");
  }
  return signature;
}
