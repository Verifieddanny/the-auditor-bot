import {
  SuiClient,
  type CoinBalance,
} from "@mysten/sui.js/client";
import { fetchMetadataAndPrice } from "./coingecko.js";
import type { TokenBalance } from "./interface.ts";



const parseSuiCoinType = (
  coinType: string
): { symbol: string; decimals: number; isNative: boolean } => {
  if (coinType.endsWith("::sui::SUI")) {
    return { symbol: "SUI", decimals: 9, isNative: true };
  }

  const parts = coinType.split("::");
  const symbol = parts.pop() || "UNKNOWN";


  return { symbol: symbol, decimals: 6, isNative: false };
};

export async function getSuiTokenBalances(
  rpcUrl: string,
  walletAddress: string
): Promise<TokenBalance[]> {
  const suiClient = new SuiClient({ url: rpcUrl });
  const balances: TokenBalance[] = [];
  const chainName = "Sui"; 

  try {
    const coinBalances: CoinBalance[] = await suiClient.getAllBalances({
      owner: walletAddress,
    });

    for (const coinBalance of coinBalances) {
      const coinType = coinBalance.coinType;
      const rawBalance = BigInt(coinBalance.totalBalance);

      if (rawBalance === BigInt(0)) continue;

      const metadata = await fetchMetadataAndPrice(chainName, coinType);

      const finalDecimals = metadata.decimals;
      const symbol = metadata.symbol;

      const denominator = BigInt(10) ** BigInt(finalDecimals);
      const balanceInTokens = Number(rawBalance) / Number(denominator);

      const usdValue = metadata.priceUsd
        ? balanceInTokens * metadata.priceUsd
        : null;

      balances.push({
        symbol: symbol,
        balance: balanceInTokens.toFixed(4),
        contractAddress: coinType,
        usdValue,
      });
    }
  } catch (error) {
    console.error("Error fetching Sui token balances:", error);
  }

  return balances;
}
