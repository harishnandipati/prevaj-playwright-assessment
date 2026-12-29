import { test, expect } from '@playwright/test';
import * as ui from '../src/shopUi';
import { getOrder, listOrders, loadCatalogue, resetSession, type Order } from '../src/shopApi';
import { billing, card, totals, usd, type CatalogueProduct } from '../src/testData';

test('order placed in the UI is correct in the API', async ({ page, playwright, baseURL }, testInfo) => {
  await test.step('log in', () => ui.login(page));

  const sessionId = await test.step('open the shop and get the session id', async () => {
    await ui.openShop(page);
    return ui.readSessionId(page);
  });

  const api = await playwright.request.newContext({
    baseURL: `${baseURL}/api/shop/`, // trailing slash is needed
    extraHTTPHeaders: { 'X-Session-Id': sessionId },
  });

  let catalogue: CatalogueProduct[] = [];
  let orderId = '';

  await test.step('start with a clean session', async () => {
    await resetSession(api);
    catalogue = await loadCatalogue(api);
    await ui.openShop(page);
    await expect(page.getByTestId('cart-button')).toContainText('0 items');
  });

  await test.step('add the three products', async () => {
    let count = 0;
    for (const product of catalogue) {
      await ui.addToCart(page, product.name, ++count);
    }
  });

  const cart = await ui.openCart(page);

  await test.step('set quantities', async () => {
    for (const product of catalogue) {
      await ui.setQuantity(cart, product);
    }
  });

  // Soft assertions: every price difference gets reported, and the test still fails.
  await test.step('verify cart lines and totals', async () => {
    await expect(cart.getByTestId(/^cart-item-\d+$/)).toHaveCount(catalogue.length);

    for (const product of catalogue) {
      const line = cart.getByTestId(`cart-item-${product.id}`);
      await expect(line).toContainText(product.name);
      await expect(cart.getByTestId(`cart-qty-${product.id}`)).toHaveText(String(product.quantity));
      await expect.soft(line, `${product.name} unit price`).toContainText(usd(product.unitPrice));
      await expect.soft(line, `${product.name} line total`).toContainText(usd(product.lineTotal));
    }

    await expect.soft(cart.getByTestId('cart-subtotal'), 'subtotal').toContainText(usd(totals.subtotal));
    await expect.soft(cart.getByTestId('cart-tax'), 'tax').toContainText(usd(totals.tax));
    await expect.soft(cart.getByTestId('cart-total'), 'total').toContainText(usd(totals.total));
  });

  await test.step('check out', async () => {
    await ui.fillCheckout(cart);
    orderId = await ui.placeOrder(page, cart);
    await testInfo.attach('order-confirmation', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
  });

  await test.step(`verify the order through the API`, async () => {
    const orders = await listOrders(api);
    const listed = orders.items.find((o) => o.id === orderId);
    expect(listed, `${orderId} should be in the order list`).toBeDefined();
    expect.soft(orders.total, 'only one order in a clean session').toBe(1);

    const order: Order = await getOrder(api, orderId);
    await testInfo.attach('api-order.json', {
      body: JSON.stringify(order, null, 2),
      contentType: 'application/json',
    });

    expect(order.id).toBe(orderId);
    expect(order).toEqual(listed);
    expect.soft(order.status, 'order status').toBe('paid');

    // exactly these products, nothing extra
    expect(order.items.map((i) => i.productId).sort()).toEqual(catalogue.map((p) => p.id).sort());

    for (const product of catalogue) {
      const item = order.items.find((i) => i.productId === product.id)!;
      expect.soft(item.name, 'name').toBe(product.name);
      expect.soft(item.quantity, `${product.name} quantity`).toBe(product.quantity);
      expect.soft(item.price, `${product.name} unit price`).toBe(product.unitPrice);
      expect.soft(item.lineTotal, `${product.name} line total`).toBe(product.lineTotal);
    }

    expect.soft(order.itemCount, 'item count').toBe(totals.itemCount);
    expect.soft(order.subtotal, 'subtotal').toBe(totals.subtotal);
    expect.soft(order.tax, 'tax').toBe(totals.tax);
    expect.soft(order.shipping, 'shipping').toBe(totals.shipping);
    expect.soft(order.total, 'total').toBe(totals.total);
    expect.soft(order.currency, 'currency').toBe(totals.currency);

    expect.soft(order.billing, 'billing details').toEqual(billing);

    // The API returns only these payment fields. "paid" above is the transaction status.
    expect.soft(order.payment, 'payment').toEqual({
      method: 'credit-card',
      cardLast4: card.number.slice(-4),
    });
    expect.soft(JSON.stringify(order), 'full card number must not be exposed').not.toContain(card.number);
  });

  await api.dispose();
});
