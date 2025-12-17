import {
  RpcProvider,
  Contract,
  type Uint256,
  uint256,
  type Abi,
} from "starknet";
import type { TokenBalance } from "./interface.ts";
import { fetchMetadataAndPrice } from "./coingecko.js";

const uint256ToBN = uint256.uint256ToBN;

interface StarknetToken {
  symbol: string;
  address: string;
  decimals: number;
}

const STARKNET_TOKENS: StarknetToken[] = [
  {
    symbol: "ETH",
    address:
      "0x049d36570d4e46f48e99674bd3fcc84644ddd6b96f7c741b1562b82f9e004dc7",
    decimals: 18,
  },
  {
    symbol: "STRK",
    address:
      "0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d",
    decimals: 18,
  },
  // Add other tokens here...
];

const ERC20_ABI = [
  {
    type: "function",
    name: "balanceOf",
    inputs: [{ name: "account", type: "ContractAddress" }],
    outputs: [{ name: "balance", type: "Uint256" }],
    stateMutability: "view",
  },
] as unknown as Abi[];

/**
 * Fetches balances for a defined list of tokens on Starknet.
 * @param rpcUrl The Alchemy Starknet RPC URL.
 * @param walletAddress The Starknet wallet address.
 * @returns A promise that resolves to an array of TokenBalance objects.
 */
export const getStarknetTokenBalance = async (
  rpcUrl: string,
  walletAddress: string
): Promise<TokenBalance[]> => {
  const provider = new RpcProvider({ nodeUrl: rpcUrl });
  const cgChainName = "starknet";

  const balancesPromises = STARKNET_TOKENS.map(async (token: StarknetToken) => {
    try {
      const tokenContract = new Contract({
        abi: ERC20_ABI,
        address: token.address,
        providerOrAccount: provider,
      });

      const [rawBalanceUint256] = (await tokenContract.balanceOf(
        walletAddress
      )) as [Uint256];

      const rawBalance = uint256ToBN(rawBalanceUint256);

      const denominator = BigInt(10) ** BigInt(token.decimals);
      const balanceInTokens = Number(rawBalance) / Number(denominator);

      if (balanceInTokens <= 0) return null;

      const metadata = await fetchMetadataAndPrice(cgChainName, token.address);

      const usdValue: number = metadata.priceUsd
        ? balanceInTokens * metadata.priceUsd
        : 0;

      return {
        symbol: metadata.symbol, 
        balance: balanceInTokens.toFixed(4),
        contractAddress: token.address,
        usdValue: usdValue
      } as TokenBalance;
    } catch (error) {
      console.error(`Error fetching balance for ${token.symbol}:`, error);
    }
    return null;
  });

  const resolvedBalances = await Promise.all(balancesPromises);

  return resolvedBalances.filter((b): b is TokenBalance => b !== null);
};
