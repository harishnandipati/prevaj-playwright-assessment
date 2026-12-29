import { expect, type Locator, type Page } from '@playwright/test';
import { billing, card, user, type CatalogueProduct } from './testData';

export async function login(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Username').fill(user.username);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByTestId('welcome-message')).toBeVisible();
}

export async function openShop(page: Page) {
  await page.goto('/shopping');
  await expect(page.getByTestId('products-loading')).toBeHidden();
}

// The shop shows which sandbox the browser is using. We send the same id from the API side.
export async function readSessionId(page: Page): Promise<string> {
  const label = page.getByTestId('sandbox-id');
  await expect(label).toHaveText(/^[\w-]{8,}$/);
  // Reload once so the session cookie is settled before we read the id we will use.
  await page.reload();
  await expect(label).toHaveText(/^[\w-]{8,}$/);
  return (await label.innerText()).trim();
}

export async function addToCart(page: Page, name: string, expectedCount: number) {
  await page.getByRole('textbox', { name: 'Search for items' }).fill(name);

  const productCard = page
    .getByTestId(/^product-\d+$/)
    .filter({ has: page.getByRole('heading', { name, exact: true }) });

  await productCard.getByRole('button', { name: 'Add to Cart' }).click();
  await expect(page.getByTestId('cart-button')).toContainText(`${expectedCount} items`);
}

export async function openCart(page: Page): Promise<Locator> {
  await page.getByTestId('cart-button').click();
  const cart = page.getByTestId('checkout-modal');
  await expect(cart).toBeVisible();
  return cart;
}

export async function setQuantity(cart: Locator, product: CatalogueProduct) {
  const quantity = cart.getByTestId(`cart-qty-${product.id}`);
  await expect(quantity).toHaveText('1');

  for (let next = 2; next <= product.quantity; next++) {
    await cart.getByTestId(`cart-increase-${product.id}`).click();
    await expect(quantity).toHaveText(String(next));
  }
}

export async function fillCheckout(cart: Locator) {
  await cart.getByTestId('billing-firstname').fill(billing.firstName);
  await cart.getByTestId('billing-lastname').fill(billing.lastName);
  await cart.getByTestId('billing-email').fill(billing.email);
  await cart.getByTestId('billing-phone').fill(billing.phone);
  await cart.getByTestId('billing-address').fill(billing.address);
  await cart.getByTestId('billing-city').fill(billing.city);
  await cart.getByTestId('billing-zipcode').fill(billing.zipCode);

  const country = cart.getByTestId('billing-country').or(cart.getByLabel(/country/i)).first();
  await country.selectOption(billing.country);

  const cardNumber = cart
    .getByTestId(/card-?number/i)
    .or(cart.getByLabel(/card number/i))
    .or(cart.getByPlaceholder(/card number|1234|4242/i))
    .first();

  // Card is normally preselected. If the fields are hidden, pick the card option first.
  if (!(await cardNumber.isVisible())) {
    await cart
      .getByTestId(/payment-(credit-?)?card$/i)
      .or(cart.getByText(/credit card/i))
      .first()
      .click();
  }

  await cardNumber.fill(card.number);
  await cart
    .getByTestId(/card-?(holder|name)/i)
    .or(cart.getByLabel(/name on card|card ?holder|card name/i))
    .or(cart.getByPlaceholder(/name on card|card ?holder|john|jane/i))
    .first()
    .fill(card.name);
  await cart
    .getByTestId(/expiry/i)
    .or(cart.getByLabel(/expiry|expiration/i))
    .or(cart.getByPlaceholder(/MM ?\/ ?YY/i))
    .first()
    .fill(card.expiry);
  await cart
    .getByTestId(/cvv|cvc/i)
    .or(cart.getByLabel(/cvv|cvc|security code/i))
    .or(cart.getByPlaceholder(/cvv|cvc|^123$/i))
    .first()
    .fill(card.cvv);
}

export async function placeOrder(page: Page, cart: Locator): Promise<string> {
  await cart.getByTestId('place-order').click();
  await expect(page.getByTestId('payment-success')).toBeVisible();

  const orderId = page.getByTestId('order-id');
  await expect(orderId).toHaveText(/ORD-\d+/);
  return (await orderId.innerText()).match(/ORD-\d+/)![0];
}
