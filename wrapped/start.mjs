// Runs PoWFaucet for one asset. Settings come from .env (see .env.example) or the environment.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

// The Runes faucet's backups, in the same order.
const BACKUP_RPCS = [
  ["https://base-rpc.publicnode.com", "publicnode", 9],
  ["https://base.drpc.org", "drpc", 8, true],
  ["https://mainnet.base.org", "base-public", 7, true],
  ["https://base.meowrpc.com", "meowrpc", 6, true],
  ["https://base.api.pocket.network", "pocket", 5, true],
];

// Fills this server's settings into a generated config. Secrets are not written: PoWFaucet reads those from the environment.
export function serverConfig(yaml, env) {
  const set = (text, line, value) => {
    if (!line.test(text)) throw new Error(`config has no line matching ${line}`);
    return text.replace(line, () => value);
  };
  const proxies = env.PROXY_COUNT || "0";
  if (!/^\d+$/.test(proxies)) throw new Error("PROXY_COUNT must be a whole number");
  yaml = set(yaml, /^httpProxyCount:.*$/m, `httpProxyCount: ${proxies}`);
  if (env.PORT) yaml = set(yaml, /^serverPort:.*$/m, `serverPort: ${Number(env.PORT)}`);
  if (env.SITE_ORIGIN) yaml = set(yaml, /^corsAllowOrigin:.*$/m, `corsAllowOrigin: [${JSON.stringify(new URL(env.SITE_ORIGIN).origin)}]`);
  if (env.ALCHEMY_RPC_URL) {
    const rpcs = [[new URL(env.ALCHEMY_RPC_URL).href, "alchemy", 10], ...BACKUP_RPCS];
    yaml = set(yaml, /^ethRpcHost:.*$/m, ["ethRpcHost:", ...rpcs.map(([url, name, priority, metered]) =>
      `  - url: ${JSON.stringify(url)}\n    name: "${name}"\n    priority: ${priority}${metered ? "\n    metered: true" : ""}`)].join("\n"));
  }
  return yaml;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (existsSync(here(".env"))) process.loadEnvFile(here(".env"));
  const { env } = process;
  for (const name of ["FAUCET_ASSET", "FAUCET_ETH_WALLET_KEY", "FAUCET_SECRET", "FAUCET_CAPTCHA_SECRET"]) {
    if (!env[name]) throw new Error(`set ${name} in wrapped/.env`);
  }
  const assets = JSON.parse(readFileSync(here("assets.json"), "utf8"));
  if (!Object.hasOwn(assets, env.FAUCET_ASSET)) throw new Error(`FAUCET_ASSET must be one of ${Object.keys(assets).join(", ")}`);
  // One folder per asset: it holds the database behind the per-person limits, so keep it.
  const data = here(`data/${env.FAUCET_ASSET}`);
  mkdirSync(data, { recursive: true });
  writeFileSync(join(data, "faucet-config.yaml"), serverConfig(readFileSync(here(`configs/${env.FAUCET_ASSET}.yaml`), "utf8"), env));
  const server = here("node_modules/@powfaucet/server/bundle/powfaucet.cjs");
  const child = spawn(process.execPath, ["--no-deprecation", server, `--datadir=${data}`], { stdio: "inherit", cwd: data });
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
  child.on("exit", (code) => process.exit(code ?? 1));
}
