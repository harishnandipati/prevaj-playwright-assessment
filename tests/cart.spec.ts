import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { addCartItem, getAvailableStock, getCart, loadCatalogue, resetSession } from '../src/shopApi';

test('rejects adding more than the available product stock', async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({
    baseURL: `${baseURL}/api/shop/`,
    extraHTTPHeaders: { 'X-Session-Id': randomUUID() },
  });

  try {
    await resetSession(api);
    const catalogue = await loadCatalogue(api);
    const productsWithStock = await Promise.all(
      catalogue.map(async (product) => ({
        product,
        stock: await getAvailableStock(api, product.id),
      })),
    );
    const availableProduct = productsWithStock.find(({ stock }) => stock > 0);

    expect(availableProduct, 'catalogue should contain an in-stock product').toBeDefined();
    if (!availableProduct) {
      throw new Error('No in-stock product is available to test');
    }

    const quantity = availableProduct.stock + 1;
    const response = await addCartItem(api, availableProduct.product.id, quantity);

    expect(response.status(), 'adding more than available stock').toBe(409);
    expect(await response.json()).toMatchObject({
      error: {
        code: 'INSUFFICIENT_STOCK',
        details: [{ field: 'quantity' }],
      },
    });

    expect(await getCart(api)).toEqual({
      items: [],
      itemCount: 0,
      subtotal: 0,
      shipping: 0,
      tax: 0,
      total: 0,
      currency: 'USD',
    });
  } finally {
    await api.dispose();
  }
});