import { ethers } from "ethers";
import type { TokenBalance } from "./interface.ts";
import { fetchMetadataAndPrice } from "./coingecko.js";


/**
 * Fetches all native and ERC-20 token balances for a wallet on an EVM chain.
 * This utilizes Alchemy's custom 'alchemy_getTokenBalances' and 'alchemy_getTokenMetadata' RPC methods.
 * @param rpcUrl The Alchemy RPC URL for the specific chain.
 * @param walletAddress The EVM wallet address.
 * @returns A promise that resolves to an array of TokenBalance objects.
 */

export async function getEVMTokenBalances(
  rpcUrl: string,
  walletAddress: string
): Promise<TokenBalance[]> {
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const balances: TokenBalance[] = [];

  try {
    const nativeBalanceWei = await provider.getBalance(walletAddress);
    const nativeSymbol = getNativeSymbol(rpcUrl);

    balances.push({
      symbol: nativeSymbol,
      balance: ethers.formatEther(nativeBalanceWei),
      contractAddress: "NATIVE",
    });
  } catch (error) {
    console.error("Error fetching native balances: ", error);
  }

  try {
    const tokenBalancesResponse = await provider.send(
      "alchemy_getTokenBalances",
      [walletAddress, ["erc20"]]
    );

    const tokenBalanceItems = tokenBalancesResponse.tokenBalances || [];

    const tokenPromises = tokenBalanceItems
      .filter((item: any) => item.tokenBalance !== "0")
      .map(async (item: any): Promise<TokenBalance | null> => {
        const contractAddress = item.contractAddress;
        const rawBalance = BigInt(item.tokenBalance);

        const cgChainName = getCoinGeckoChainName(rpcUrl);

        const metadata = await fetchMetadataAndPrice(
          cgChainName,
          contractAddress
        );

        const decimals = metadata.decimals;
        const symbol = metadata.symbol;

        const finalSymbol =
          symbol === "UNK" ? contractAddress.substring(0, 8) : symbol;

        const balance = ethers.formatUnits(rawBalance, decimals);

        return {
          symbol: finalSymbol,
          balance: parseFloat(balance).toFixed(4),
          contractAddress,
          usdValue: metadata.priceUsd
            ? parseFloat(balance) * metadata.priceUsd
            : null,
        };
      });

    const resolvedToken = await Promise.all(tokenPromises);

    balances.push(
      ...(resolvedToken.filter((b) => b !== null) as TokenBalance[])
    );
  } catch (error) {
    console.error("Error fetching ERC-20 token balances:", error);
  }

  return balances;
}

/**
 * Helper function to determine the native coin symbol based on the RPC URL.
 * @param rpcUrl The endpoint URL.
 * @returns The native coin symbol (e.g., "ETH", "BNB").
 */
const getNativeSymbol = (rpcUrl: string): string => {
  const url = rpcUrl.toLowerCase();
  if (url.includes("base")) return "BASE";
  if (url.includes("bnb")) return "BNB";
  if (url.includes("opt")) return "OP";
  if (url.includes("celo")) return "CELO";
  if (url.includes("monad")) return "MONAD";
  return "ETH";
};

/**
 * Maps the Alchemy RPC URL string to the specific chain ID required by the CoinGecko /coins/contract endpoint.
 * @param rpcUrl The Alchemy RPC URL for the specific chain.
 * @returns The CoinGecko Asset Platform ID string.
 */
const getCoinGeckoChainName = (rpcUrl: string): string => {
  const url = rpcUrl.toLowerCase();

  if (url.includes("eth-mainnet")) return "ethereum";
  if (url.includes("bnb-mainnet")) return "binance-smart-chain"; 
  if (url.includes("base-mainnet")) return "base";
  if (url.includes("opt-mainnet")) return "optimistic-ethereum";
  if (url.includes("celo-mainnet")) return "celo";

  if (url.includes("monad-mainnet")) return "monad";

  return "ethereum";
};
