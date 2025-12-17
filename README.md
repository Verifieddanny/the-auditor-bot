# 🤖 The Auditor Bot | Multi-Chain Logic

The core backend engine for The Auditor. This bot interfaces with multiple blockchain RPCs to provide unified, view-only portfolio auditing.

## 🛠 Tech Stack
- **Language:** Node.js / TypeScript
- **Framework:** [grammY](https://grammy.dev/) (or Telegraf)
- **RPC Providers:** Alchemy (EVM/Starknet), Chainstack (Solana), Public Mainnet rpc (Sui)
- **Data APIs:** CoinGecko API (for real-time USD valuations)

## 🏗 System Architecture
The bot follows a "Fetch-Aggregate-Display" pattern:
1. **Input:** User sends a public wallet address.
2. **Chain Detection:** Logic determines if the address is EVM, Solana, or Sui-based.
3. **Parallel Fetching:** Queries multiple chains simultaneously to minimize latency.
4. **Aggregation:** Combines native coins and SPL/ERC20/Sui-move tokens into a single object.
5. **Formatting:** Converts raw BigInt balances into human-readable units.

## 🔐 Security Principles
- **Strictly View-Only:** The bot never requests private keys or `ed25519` signatures.
- **Data Privacy:** Wallet addresses are cached for session speed but never sold or shared.
- **Rate Limiting:** Protects RPC usage via a per-user cooldown.

## 🚀 Deployment
```bash
npm install
# Set up .env with BOT_TOKEN and RPC_URLS
npm run start:prod
```