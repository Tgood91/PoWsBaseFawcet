# Wrapped-asset faucets

Proof-of-work faucets for Coinbase's wrapped tokens on Base mainnet, with the Runes faucet's
settings scaled to each token and its Render parts removed: visitors solve an
hCaptcha, mine in their browser, then claim. They run [PoWFaucet](https://github.com/pk910/PoWFaucet) 2.6.0 unchanged,
as an npm package, so Node.js 22 or newer is all you need.

**Status: not funded and not deployed.** Claims pay out tokens with real value.

| `FAUCET_ASSET` | Token on Base | Decimals | Claim (min / max) | Max claim in USD | Daily budget |
|---|---|---|---|---|---|
| `cbltc` | [cbLTC](https://basescan.org/token/0xcb17C9Db87B595717C857a08468793f5bAb6445F) | 8 | 0.002 / 0.005 | $0.20 | 0.01 ($0.39) |
| `cbada` | [cbADA](https://basescan.org/token/0xcbADA732173e39521CDBE8bf59a6Dc85A9fc7b8c) | 6 | 0.6 / 1.5 | $0.18 | 3 ($0.37) |
| `cbxrp` | [cbXRP](https://basescan.org/token/0xcb585250f852C6c6bf90434AB21A00f02833a4af) | 6 | 0.1 / 0.25 | $0.18 | 0.5 ($0.37) |
| `cbdoge` | [cbDOGE](https://basescan.org/token/0xcbD06E5A2B0C65597161de254AA074E489dEb510) | 8 | 1.6 / 4 | $0.18 | 8 ($0.36) |

USD figures use Coinbase spot prices from 30 Dec 2026. The claim sizes are proposals: check them against the price
before funding. Coinbase issues these tokens and can freeze an address or pause transfers. These faucets are not
affiliated with Coinbase.

## Run one

```sh
cd wrapped
npm install
cp .env.example .env     # fill it in; never commit it
npm start                # http://localhost:8080
```

- **Use a new wallet for each faucet.** The Runes/Sepolia burner's key has been shared, so anyone holding it could take the funds.
- Fund that wallet with the token and a little Base ETH for gas, and keep only what you can afford to lose in it. Rewards halve
  below 4 full claims (0.02 cbLTC, for example).
- Keep `data/`. It holds the database behind the per-person limits.
- To run two at once, use a second copy of this folder with its own `.env` and `PORT`.

## The page on Arweave

Arweave stores files; it cannot run a server. The page can live there, but `npm start` has to keep running somewhere
with an `https://` address, because it holds the wallet key, checks the mining and sends the payouts.

```sh
node build.mjs site cbltc https://your-faucet-server.example site/cbltc
```

Upload `site/cbltc` with `index.html` as the index. Then:

1. Set `SITE_ORIGIN` in the server's `.env` to the page's address, for example `https://name.ar.io`.
2. Add that hostname to the hCaptcha site.
3. Set `PROXY_COUNT` to the number of proxies in front of the server (1 for a cloudflared tunnel). If it is wrong,
   per-IP limits either lump everyone together or can be faked.

The server address is written into the page, and an Arweave upload cannot be changed. Use a domain you control, so
the server can move without a new upload.

## Change a claim size or add a token

Edit `assets.json`, then:

```sh
npm run build    # rewrite configs/
npm run chain    # check name, symbol, decimals and paused state against Base
npm test
```

Everything else follows from the maximum claim: the daily budget is 2 of them, rewards halve below 4 left, the faucet
stops below 1, each address gets one a day and two a week. Claims must be multiples of 0.001, because PoWFaucet's page
rounds to three decimals.
