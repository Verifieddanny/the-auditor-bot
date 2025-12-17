const coinGeckoApi = process.env.COIN_GECKO_API!;
if (!coinGeckoApi) throw new Error("COIN_GECKO_API is unset");

const BASE_URL = "https://api.coingecko.com/api/v3";
const API_KEY_QUERY = `x_cg_demo_api_key=${coinGeckoApi}`; 

const COINGECKO_NETWORK_MAP: { [key: string]: string } = {
    "sui": "sui",
    "ethereum": "ethereum",
    "solana": "solana",
    "bnb-smart-chain": "binance-smart-chain",
    "starknet": "starknet", 
};

interface TokenMetadata {
    symbol: string;
    decimals: number;
    priceUsd: number | null;
}

/**
 * Fetches token metadata and price using the CoinGecko V3 /coins/{network}/contract/{address} endpoint.
 * This is the standard free-tier method for getting metadata.
 * @param chain The simplified chain name (e.g., 'sui', 'ethereum').
 * @param contractAddress The token's contract address/coin type.
 */
export async function fetchMetadataAndPrice(
    chain: string,
    contractAddress: string
): Promise<TokenMetadata> {
    const networkId = COINGECKO_NETWORK_MAP[chain.toLowerCase()];

    if (!networkId) {
        console.warn(`CoinGecko Network ID not found for chain: ${chain}`);
        return { symbol: 'UNK', decimals: 18, priceUsd: null };
    }

    try {
        const url = `${BASE_URL}/coins/${networkId}/contract/${contractAddress}?${API_KEY_QUERY}`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            console.error(`CoinGecko API returned status ${response.status} for ${networkId}/${contractAddress}`);
            return { symbol: 'UNK', decimals: 18, priceUsd: null };
        }

        const data = await response.json(); 

        
        const symbol = data.symbol?.toUpperCase();
        const decimals = data.detail_platforms?.[networkId]?.decimal_place; 
        
        const priceUsd = data.market_data?.current_price?.usd || null; 
        
        const finalSymbol = symbol || contractAddress.substring(0, 8).toUpperCase();
        const finalDecimals = decimals || 18;

        return {
            symbol: finalSymbol,
            decimals: finalDecimals,
            priceUsd: priceUsd,
        };

    } catch (error) {
        console.error(`CoinGecko error for ${chain} ${contractAddress}:`, error);
        return { symbol: 'UNK', decimals: 18, priceUsd: null }; 
    }
}