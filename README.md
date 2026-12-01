# SPS Store

Public storefront for the SPS scout store. Customers browse the items the team has
opened for public sale and place orders - orders land in the SPS Warehouse app exactly
like the public order link (`/order`), through the same `public-order` Supabase edge
function on the same project. No separate catalog, no duplicate stock.

- Served at https://sps-warehouse.vercel.app/website (rewrite in the warehouse repo
  proxies `/website/*` to this project) and directly at
  https://sps-store.vercel.app/website.
- Order form: name, phone, Magmo3a (3ashera 1/2), Fare2, Raht/Tale3a. No address -
  pickup from the church. Mapped to the backend as `ashira` = Magmo3a,
  `team` = "Fare2 - Raht".
- Payment: Instapay or cash, same numbers as /order, WhatsApp confirmation.
- English default, full Arabic switch.

## Dev

```
npm install
npm run build
```

Optional env overrides: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
`VITE_ORDER_ENDPOINT`, `VITE_TURNSTILE_SITE_KEY`.

## Notes

- The Turnstile captcha key is bound to the sps-warehouse.vercel.app hostname, so the
  "I am human" check only works through the /website URL.
- The `public-order` edge function only accepts browser calls from the warehouse
  origin, so the store fully works through /website. Direct visits to
  sps-store.vercel.app need the store origin added to the function's allowlist.
