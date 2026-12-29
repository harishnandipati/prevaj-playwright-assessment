// Expected values come straight from the assessment sheet.
// If the application shows something else, that is a defect, so don't "fix" these.

export const user = {
  username: 'practice',
  password: 'SuperSecretPassword!',
};

export const products = [
  { name: 'Bluetooth Headphones', unitPrice: 59.99, quantity: 1, lineTotal: 59.99 },
  { name: 'Desk Lamp', unitPrice: 24.99, quantity: 2, lineTotal: 49.98 },
  { name: 'Mechanical Keyboard', unitPrice: 89.99, quantity: 3, lineTotal: 269.97 },
];

export const totals = {
  subtotal: 379.94,
  tax: 79.79, // 21% of the subtotal, rounded once
  shipping: 0,
  total: 459.73,
  currency: 'USD',
  itemCount: 6,
};

// Dummy data only
export const billing = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  phone: '+31 6 12345678',
  address: 'Damrak 1',
  city: 'Amsterdam',
  zipCode: '1012 LG',
  country: 'Netherlands',
};

// Test card published in the API docs
export const card = {
  number: '4242424242424242',
  name: 'Ada Lovelace',
  expiry: '12/30',
  cvv: '123',
};

export const usd = (amount: number) => `$${amount.toFixed(2)}`;

export type CatalogueProduct = (typeof products)[number] & { id: number };
