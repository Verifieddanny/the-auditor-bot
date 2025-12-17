export interface TokenBalance {
  symbol: string;
  balance: string;
  contractAddress: string;
  usdValue?: number | null;
}