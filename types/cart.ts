export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  price: number | null;
  image: string;
  size: string;
  colour: string;
  quantity: number;
}

export interface UpsertCartItemPayload {
  productId: string;
  size: string;
  colour: string;
  quantity: number;
}

export interface RemoveCartItemPayload {
  productId: string;
  size: string;
  colour: string;
}
