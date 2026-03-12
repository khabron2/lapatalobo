import { Product } from './types';

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: '1',
    name: 'Sandwich Clásico',
    description: 'Delicioso sandwich con jamón, queso, lechuga y tomate.',
    price: 1200,
    image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80',
    category: 'Sandwiches'
  },
  {
    id: '2',
    name: 'Sandwich con Papas',
    description: 'Sandwich completo acompañado de una porción de papas fritas crujientes.',
    price: 1500,
    image: 'https://images.unsplash.com/photo-1550507992-eb63ffee0847?auto=format&fit=crop&w=800&q=80',
    category: 'Sandwiches'
  },
  {
    id: '3',
    name: 'Sandwich con Batatas',
    description: 'Sandwich completo con batatas fritas dulces y saladas.',
    price: 1600,
    image: 'https://images.unsplash.com/photo-1623238913973-21e45cced554?auto=format&fit=crop&w=800&q=80',
    category: 'Sandwiches'
  },
  {
    id: '4',
    name: 'Pierna de Cerdo (Encargo)',
    description: 'Pierna de cerdo horneada lentamente. Incluye salsas a elección. Pedido con anticipación.',
    price: 0,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
    category: 'Pierna de Cerdo',
    isCustomizable: true,
    hasPriceOptions: true,
    priceOptions: [
      { label: 'Para 20 personas', price: 130000 },
      { label: 'Para 30 personas', price: 140000 },
      { label: 'Para 40 personas', price: 150000 }
    ]
  }
];

export const SAUCES = [
  'criolla',
  'barbacoa',
  'alioli',
  'mostaza miel',
  'picante',
  'chimichurri'
];
