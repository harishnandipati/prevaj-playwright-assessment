# Prevaj – Senior QA Playwright assessment

One end-to-end test: buy three products in the practice shop through the UI, then check the same order through the API.

## Setup

You need Node.js 20 or newer.

```bash
npm install
npx playwright install chromium
```

On Linux, use `npx playwright install --with-deps chromium`.

## Run

```bash
npm test              # headless
npm run test:headed   # watch it in the browser
npm run report        # open the HTML report after a run
```

No environment variables or config changes are needed.

## What the test does

1. Logs in with the practice account shown on the login page.
2. Opens the shop, reads the session id and resets that session.
3. Looks up the product ids from `GET /products`.
4. Adds the three products and sets quantities 1, 2 and 3.
5. Checks the cart: items, unit prices, line totals, subtotal, tax and total.
6. Checks out with dummy details and the documented test card, and captures the order id.
7. Reads the order back with `APIRequestContext` and checks id, status, items, amounts, billing and payment.

## How the session is shared

The shop keeps a separate cart and order list per session and shows the current session id on the page.
The test reads that id and sends it as the `X-Session-Id` header on all its API calls, so both sides
work on the same data. `POST /reset` is called first, so each run starts clean.

## Project layout

```
src/testData.ts              expected values and dummy data
src/shopUi.ts                browser actions
src/shopApi.ts               API calls
tests/purchase-order.spec.ts the workflow and assertions
```

## Design decisions

- I kept it small. With a single workflow, a few helper functions are easier to follow than a full page object framework.
- Product ids are never hardcoded.
- Expected amounts come from the assessment sheet and are not calculated from the app, so a wrong price shows up as a failure.
- Amount checks are soft assertions, so one run reports all the differences instead of stopping at the first.
- No fixed waits. The test relies on Playwright's auto-waiting assertions.
- Selectors use test ids and labels. The card and country fields have a few fallbacks.

## Notes and limitations

- The login page is a client-side practice form and does not create a server session. The shop session is what ties the UI to the API.
- The API has no separate transaction id or payment status. A successful payment is shown by order status `paid`.
- The test depends on a public site, so an outage or a UI change there can fail it.

## Results

After a run:

- `playwright-report/` – HTML report, including the confirmation screenshot and the API order JSON
- `test-results/results.json` – machine-readable results
