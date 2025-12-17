import {
  Bot,
  Keyboard,
  session,
  type SessionFlavor,
  type Context,
  webhookCallback,
} from "grammy";

import { getEVMTokenBalances } from "../lib/evm_chain.js";
import { getSolanaTokenBalances } from "../lib/solana_chain.js";
import { getStarknetTokenBalance } from "../lib/starknet_chain.js";
import { getSuiTokenBalances } from "../lib/sui_chain.js";

import {
  EthMainnet,
  BaseMainnet,
  OpMainnet,
  StarknetMainnet,
  BNBSmartChainMainnet,
  CeloMainnet,
  MonadMainnet,
  SolanaMainnet,
  SuiMainnet,
} from "../utils/constants.js";
import { type TokenBalance } from "../lib/interface.js";
import type { IncomingMessage, ServerResponse } from "http";

interface SessionData {
  step: "idle" | "waiting_for_address";
  chain: string; // e.g., 'Ethereum', 'Solana', 'Sui'
}

type MyContext = Context &
  SessionFlavor<SessionData> & {
    reply: (text: string, options?: any) => Promise<any>;
  };

const token = process.env.TG_BOT_API_KEY!;
if (!token) throw new Error("TG_BOT_API_KEY is unset");
const bot = new Bot<MyContext>(token);

bot.use(
  session({
    initial: (): SessionData => ({
      step: "idle",
      chain: "",
    }),
  })
);

const SUPPORTED_CHAINS: { [key: string]: { rpc: string; evm: boolean } } = {
  "Sui 🌊": { rpc: SuiMainnet, evm: false },
  "Base 🔵": { rpc: BaseMainnet, evm: true },
  "Celo 🟡": { rpc: CeloMainnet, evm: true },
  "Ethereum ⚫": { rpc: EthMainnet, evm: true },
  "Solana ☀️": { rpc: SolanaMainnet, evm: false },
  "Starknet ✨": { rpc: StarknetMainnet, evm: false },
  "Optimism 🔴": { rpc: OpMainnet, evm: true },
  "BNB Chain 🪙": { rpc: BNBSmartChainMainnet, evm: true },
  "Monad 🟣": { rpc: MonadMainnet, evm: true },
};

const chainKeyboard = new Keyboard()
  .text("Sui 🌊")
  .text("Base 🔵")
  .text("Celo 🟡")
  .row()
  .text("Ethereum ⚫")
  .text("Solana ☀️")
  .row()
  .text("Starknet ✨")
  .text("Optimism 🔴")
  .row()
  .text("BNB Chain 🪙")
  .text("Monad 🟣")
  .row()
  .text("ℹ️ Start Over / Info")
  .resized()
  .persistent();

bot.command("start", async (ctx) => {
  ctx.session.step = "idle";
  ctx.session.chain = "";

  await ctx.reply(
    "👋 Welcome to The Auditor Bot! I can view token balances on multiple chains.",
    {
      reply_markup: chainKeyboard,
    }
  );
  await ctx.reply(
    "Please select the blockchain you wish to audit, or press 'ℹ️ Start Over / Info'.",
    {
      reply_markup: chainKeyboard,
    }
  );
});

bot.hears(Object.keys(SUPPORTED_CHAINS), async (ctx) => {
  const chainName = ctx.message?.text;
  ctx.session.chain = chainName ?? "";
  ctx.session.step = "waiting_for_address";

  await ctx.reply(`You selected <b>${chainName}</b>.`, {
    parse_mode: "HTML",
  });

  await ctx.reply(
    `Please reply with the <b>wallet address</b> you wish to view on ${chainName}. 📥`,
    {
      parse_mode: "HTML",
    }
  );
});

bot.on("message:text", async (ctx) => {
  if (ctx.session.step !== "waiting_for_address") {
    return ctx.reply("Please start by selecting a chain first or use /start.", {
      reply_markup: chainKeyboard,
    });
  }

  const walletAddress = ctx.message.text.trim();
  const chainName = ctx.session.chain;
  const { rpc, evm } = SUPPORTED_CHAINS[chainName] as {
    rpc: string;
    evm: boolean;
  };
  let results: TokenBalance[] = [];

  await ctx.reply(
    `🔍 Searching ${chainName} for address: <code>${walletAddress}</code>...`,
    {
      parse_mode: "HTML",
    }
  );

  try {
    if (evm) {
      results = await getEVMTokenBalances(rpc, walletAddress);
    } else if (chainName.includes("Solana")) {
      results = await getSolanaTokenBalances(rpc, walletAddress);
    } else if (chainName.includes("Starknet")) {
      results = await getStarknetTokenBalance(rpc, walletAddress);
    } else if (chainName.includes("Sui")) {
      results = await getSuiTokenBalances(rpc, walletAddress);
    } else {
      return ctx.reply("❌ Error: Unknown chain type selected.");
    }

    if (results.length === 0) {
      await ctx.reply(
        `✅ No significant token balances found for <code>${walletAddress}</code> on ${chainName}.`,
        { parse_mode: "HTML" }
      );
    } else {
      const formattedResults = formatResults(results, chainName, walletAddress);
      await ctx.reply(formattedResults, { parse_mode: "HTML" });
    }
  } catch (error) {
    console.error(`Fatal error processing ${chainName}:`, error);
    await ctx.reply(
      "💔 An API error occurred while fetching data. Please try again later or check the address format."
    );
  } finally {
    ctx.session.step = "idle";
    await ctx.reply("What would you like to check next?", {
      reply_markup: chainKeyboard,
    });
  }
});

function formatResults(
  balances: TokenBalance[],
  chainName: string,
  address: string
): string {
  let message = `<b>💰 Token Balances on ${chainName}</b>\n`;
  message += `<i>Address:</i> <code>${address.substring(0, 10)}...</code>\n\n`;

  balances.sort((a, b) => (b.usdValue || 0) - (a.usdValue || 0));

  for (const item of balances) {
    let line = `• <b>${item.balance} ${item.symbol}</b>`;

    if (item.usdValue) {
      line += ` (~$${item.usdValue.toFixed(2)} USD)`;
    }
    message += line + "\n";
  }

  message += "\n<i>Data powered by Alchemy, Chainstack, and CoinGecko.</i>";
  return message;
}

// Dev environment - long polling
// bot.start();

export default async (req: IncomingMessage, res: ServerResponse) => {
  if (req.method !== "POST") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("The bot handler is listening for POST requests.");
    return;
  }

  const handler = webhookCallback(bot, "https");

  try {
    await handler(req, res);
  } catch (error) {
    console.error("GrammY webhook handler error:", error);

    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Internal Server Error");
  }
};
