export type Category = 'Sandwiches' | 'Pierna de Cerdo' | 'Promociones';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: Category;
  isCustomizable?: boolean; // For Pierna de Cerdo
  hasPriceOptions?: boolean;
  priceOptions?: { label: string; price: number }[];
  promoType?: 'none' | 'percentage' | '2x1';
  discountValue?: number; // e.g., 10 for 10%
}

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  selectedSauces?: string[];
  deliveryDate?: string;
  deliveryAddress?: string;
  additionalNotes?: string;
}

export interface OrderData {
  customerName: string;
  phone: string;
  paymentMethod: 'efectivo' | 'transferencia' | 'mercado pago';
}
