import { Connection, PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import type { TokenBalance } from "./interface.js";
import { fetchMetadataAndPrice } from "./coingecko.js";


/**
 * Fetches all SOL and SPL Token balances for a wallet on Solana.
 * @param rpcUrl The Chainstack RPC URL for Solana Mainnet.
 * @param walletAddress The Solana wallet address (base58 encoded).
 * @returns A promise that resolves to an array of TokenBalance objects.
 */

export const getSolanaTokenBalances = async (
  rpcUrl: string,
  walletAddress: string
): Promise<TokenBalance[]> => {
  const connection = new Connection(rpcUrl, "confirmed");
  const publicKey = new PublicKey(walletAddress);
  const balances: TokenBalance[] = [];
  const chainName = "Solana";

  try {
    const solBalanceLamports = await connection.getBalance(publicKey);
    const solBalance = solBalanceLamports / LAMPORTS_PER_SOL;

    balances.push({
      symbol: "SOL",
      balance: solBalance.toFixed(4),
      contractAddress: "NATIVe",
    });
  } catch (error) {
    console.error("Error fetching SOL balance:", error);
  }

  try {
    const tokenAccounts = await connection.getParsedTokenAccountsByOwner(
      publicKey,
      {
        programId: new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXAbZiyZSLeBNcWbhD9"),
      }
    );

    const tokenPromises = tokenAccounts.value
      .filter((account) => account.account.data.parsed.info.tokenAmount.uiAmount > 0)
      .map(async (account): Promise<TokenBalance | null> => {
        const { info, mint } = account.account.data.parsed;
        const rawBalance = BigInt(info.tokenAmount.amount); 
        const tokenAmountString = info.tokenAmount.uiAmountString; 
        
        const metadata = await fetchMetadataAndPrice(chainName, mint);
        
        const finalDecimals = metadata.decimals; 
        const symbol = metadata.symbol;
        
        const balanceInTokens = Number(tokenAmountString); 
        
        const usdValue = metadata.priceUsd
          ? balanceInTokens * metadata.priceUsd
          : null;

        return {
          symbol: symbol,
          balance: balanceInTokens.toFixed(4),
          contractAddress: mint,
          usdValue,
        };
      });

    const resolvedTokens = await Promise.all(tokenPromises);
    balances.push(
      ...(resolvedTokens.filter((b) => b !== null) as TokenBalance[])
    );
  } catch (error) {
    console.error("Error fetching SPL token balances:", error);
  }
  return balances;
};