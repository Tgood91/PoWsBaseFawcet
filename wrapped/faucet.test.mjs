import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { config, page, units } from "./build.mjs";
import { serverConfig } from "./start.mjs";

const assets = JSON.parse(readFileSync(new URL("./assets.json", import.meta.url), "utf8"));

test("amounts convert exactly", () => {
  assert.equal(units("0.002", 8), 200000n);
  assert.equal(units("0.1", 6), 100000n);
  assert.throws(() => units("0.0000001", 6));
  assert.throws(() => units("-1", 6));
});

test("the committed configs match assets.json", () => {
  for (const [key, asset] of Object.entries(assets)) {
    assert.equal(readFileSync(new URL(`./configs/${key}.yaml`, import.meta.url), "utf8"), config(asset), `${key}: run npm run build`);
  }
});

test("claims the page would round are refused", () => {
  assert.throws(() => config({ ...assets.cbltc, minClaim: "0.0001" }), /0\.001/);
  assert.throws(() => config({ ...assets.cbltc, minClaim: "0.006" }), /min <= max/);
});

test("server settings are filled in and secrets are left out", () => {
  const yaml = serverConfig(config(assets.cbltc), { PROXY_COUNT: "1", PORT: "8090", SITE_ORIGIN: "https://x.ar.io/", ALCHEMY_RPC_URL: "https://rpc.example/v2/$&k", FAUCET_ETH_WALLET_KEY: "topsecret" });
  assert.match(yaml, /^httpProxyCount: 1$/m);
  assert.match(yaml, /^serverPort: 8090$/m);
  assert.match(yaml, /^corsAllowOrigin: \["https:\/\/x\.ar\.io"\]$/m);
  assert.ok(yaml.includes('ethRpcHost:\n  - url: "https://rpc.example/v2/$&k"\n    name: "alchemy"'));
  assert.ok(!yaml.includes("topsecret"));
  assert.throws(() => serverConfig(config(assets.cbltc), { PROXY_COUNT: "one" }));
});

test("the static page points at the server", () => {
  const html = page(assets.cbltc, "https://faucet.example");
  assert.ok(html.includes('"apiUrl":"https://faucet.example/api"') && html.includes('"wsBaseUrl":"wss://faucet.example/ws"'));
});
