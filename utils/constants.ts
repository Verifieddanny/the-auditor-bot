const alchemyToken = process.env.ALCHEMY_API!;
if (!alchemyToken) throw new Error("ALCHEMY_API is unset");

const chainstackApi = process.env.CHAINSTACK_API!;
if (!chainstackApi) throw new Error("CHAINSTACK_API is unset");

export const EthMainnet = `https://eth-mainnet.g.alchemy.com/v2/${alchemyToken}`;
export const BaseMainnet = `https://base-mainnet.g.alchemy.com/v2/${alchemyToken}`;
export const OpMainnet = `https://opt-mainnet.g.alchemy.com/v2/${alchemyToken}`;
export const StarknetMainnet = `https://starknet-mainnet.g.alchemy.com/starknet/version/rpc/v0_10/${alchemyToken}`;
export const BNBSmartChainMainnet = `https://bnb-mainnet.g.alchemy.com/v2/${alchemyToken}`;
export const CeloMainnet = `https://celo-mainnet.g.alchemy.com/v2/${alchemyToken}`;
export const MonadMainnet = `https://monad-mainnet.g.alchemy.com/v2/${alchemyToken}`;

export const SolanaMainnet = `https://solana-mainnet.core.chainstack.com/${chainstackApi}`;

export const SuiMainnet = "https://fullnode.mainnet.sui.io:443";
