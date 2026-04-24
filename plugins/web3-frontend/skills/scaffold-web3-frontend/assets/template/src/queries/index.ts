// Example query/contract interaction utilities
// This directory is for organizing your blockchain queries and contract interactions

import { ethers } from "ethers";
import type { Eip1193Provider } from "ethers";

export async function getBalance(
  wallet: Eip1193Provider,
  address: string
): Promise<string> {
  const provider = new ethers.BrowserProvider(wallet);
  const balance = await provider.getBalance(address);
  return ethers.formatEther(balance);
}
