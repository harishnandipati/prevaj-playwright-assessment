import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { products, type CatalogueProduct } from './testData';

export interface CartItem {
  productId: number;
  sku: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

export interface Cart {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  currency: string;
}

export interface OrderItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  status: string;
  items: OrderItem[];
  itemCount: number;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  currency: string;
  billing: Record<string, string>;
  payment: Record<string, string>;
}

async function getJson<T>(api: APIRequestContext, path: string): Promise<T> {
  const response = await api.get(path);
  expect(response.status(), `GET ${path}`).toBe(200);
  return response.json() as Promise<T>;
}

export async function resetSession(api: APIRequestContext) {
  const response = await api.post('reset');
  expect(response.status(), 'POST reset').toBe(200);
}

export async function getAvailableStock(api: APIRequestContext, productId: number): Promise<number> {
  const product = await getJson<{ stock: number }>(api, `products/${productId}`);
  return product.stock;
}

export const addCartItem = (
  api: APIRequestContext,
  productId: number,
  quantity: number,
): Promise<APIResponse> => api.post('cart/items', { data: { productId, quantity } });

export const getCart = (api: APIRequestContext) => getJson<Cart>(api, 'cart');

// Product ids are looked up by name, never hardcoded
export async function loadCatalogue(api: APIRequestContext): Promise<CatalogueProduct[]> {
  const { items } = await getJson<{ items: { id: number; name: string }[] }>(api, 'products?limit=50');

  return products.map((product) => {
    const match = items.find((item) => item.name === product.name);
    expect(match, `"${product.name}" should exist in the catalogue`).toBeDefined();
    return { ...product, id: match!.id };
  });
}

export const listOrders = (api: APIRequestContext) =>
  getJson<{ items: Order[]; total: number }>(api, 'orders');

export const getOrder = (api: APIRequestContext, id: string) => getJson<Order>(api, `orders/${id}`);
