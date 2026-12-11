export type Eip1193Provider = {
  request(input: { method: string; params?: unknown[] }): Promise<unknown>;
};

export async function assertWalletNetworkMatches(
  provider: Eip1193Provider,
  expectedChainId: number,
): Promise<void> {
  if (!Number.isSafeInteger(expectedChainId) || expectedChainId <= 0) {
    throw new Error("Payment authorization has an invalid network ID.");
  }

  const walletChainId = await provider.request({ method: "eth_chainId" });
  if (
    typeof walletChainId !== "string" ||
    !/^0x[0-9a-f]+$/i.test(walletChainId)
  ) {
    throw new Error("The wallet returned an invalid network ID.");
  }

  const actualChainId = BigInt(walletChainId);
  if (actualChainId !== BigInt(expectedChainId)) {
    throw new Error(
      `Wallet is connected to chain ID ${actualChainId}. This payment requires chain ID ${expectedChainId}; switch networks and try again.`,
    );
  }
}
