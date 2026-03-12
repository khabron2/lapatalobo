/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  ShoppingBag, 
  Plus, 
  Minus, 
  Trash2, 
  ChevronRight, 
  Sun, 
  Moon, 
  Settings, 
  X, 
  Calendar,
  CheckCircle2,
  Package,
  ArrowLeft,
  PlusCircle,
  Edit,
  Save,
  Image as ImageIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product, CartItem, OrderData, Category } from './types';
import { INITIAL_PRODUCTS, SAUCES } from './constants';

export default function App() {
  // State
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [activeCategory, setActiveCategory] = useState<Category | 'Todos'>('Todos');
  
  // Customization Modal State
  const [customizingProduct, setCustomizingProduct] = useState<Product | null>(null);
  const [selectedSauces, setSelectedSauces] = useState<string[]>([]);
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [selectedPriceOption, setSelectedPriceOption] = useState<{ label: string; price: number } | null>(null);

  // Checkout State
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [orderData, setOrderData] = useState<OrderData>({
    customerName: '',
    phone: '',
    paymentMethod: 'efectivo'
  });

  // Admin Edit State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);

  // Load data
  useEffect(() => {
    const savedProducts = localStorage.getItem('pata_del_lobo_products');
    if (savedProducts) {
      const parsed = JSON.parse(savedProducts);
      // Merge INITIAL_PRODUCTS to ensure new properties like hasPriceOptions are present
      const merged = INITIAL_PRODUCTS.map(initial => {
        const saved = parsed.find((p: Product) => p.id === initial.id);
        if (saved) {
          return { ...initial, ...saved, hasPriceOptions: initial.hasPriceOptions, priceOptions: initial.priceOptions };
        }
        return initial;
      });
      setProducts(merged);
    } else {
      setProducts(INITIAL_PRODUCTS);
      localStorage.setItem('pata_del_lobo_products', JSON.stringify(INITIAL_PRODUCTS));
    }

    const savedCart = localStorage.getItem('pata_del_lobo_cart');
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }

    const savedTheme = localStorage.getItem('pata_del_lobo_theme');
    if (savedTheme === 'dark') {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  // Save cart
  useEffect(() => {
    localStorage.setItem('pata_del_lobo_cart', JSON.stringify(cart));
  }, [cart]);

  // Theme toggle
  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('pata_del_lobo_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('pata_del_lobo_theme', 'light');
    }
  };

  // Cart Logic
  const addToCart = (product: Product) => {
    if (product.isCustomizable) {
      setCustomizingProduct(product);
      setSelectedSauces([]);
      setDeliveryDate('');
      setDeliveryAddress('');
      setAdditionalNotes('');
      setSelectedPriceOption(product.priceOptions ? product.priceOptions[0] : null);
      return;
    }

    const existingItem = cart.find(item => item.productId === product.id && !item.selectedSauces);
    if (existingItem) {
      setCart(cart.map(item => 
        item.productId === product.id && !item.selectedSauces
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      const newItem: CartItem = {
        id: Math.random().toString(36).substr(2, 9),
        productId: product.id,
        name: product.name,
        price: calculatePrice(product),
        quantity: 1,
        image: product.image
      };
      setCart([...cart, newItem]);
    }
  };

  const calculatePrice = (product: Product) => {
    if (product.promoType === 'percentage' && product.discountValue) {
      return product.price * (1 - product.discountValue / 100);
    }
    return product.price;
  };

  const handleCustomizationSubmit = () => {
    if (!customizingProduct) return;
    if (customizingProduct.isCustomizable && !deliveryDate) {
      alert('Por favor selecciona una fecha de entrega');
      return;
    }

    const finalPrice = selectedPriceOption ? selectedPriceOption.price : calculatePrice(customizingProduct);

    const newItem: CartItem = {
      id: Math.random().toString(36).substr(2, 9),
      productId: customizingProduct.id,
      name: selectedPriceOption ? `${customizingProduct.name} (${selectedPriceOption.label})` : customizingProduct.name,
      price: finalPrice,
      quantity: 1,
      image: customizingProduct.image,
      selectedSauces: selectedSauces,
      deliveryDate: deliveryDate,
      deliveryAddress: deliveryAddress,
      additionalNotes: additionalNotes
    };

    setCart([...cart, newItem]);
    setCustomizingProduct(null);
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const cartTotal = useMemo(() => {
    return cart.reduce((total, item) => {
      const product = products.find(p => p.id === item.productId);
      if (product?.promoType === '2x1') {
        const pairs = Math.floor(item.quantity / 2);
        const singles = item.quantity % 2;
        return total + (pairs + singles) * item.price;
      }
      return total + item.price * item.quantity;
    }, 0);
  }, [cart, products]);

  // WhatsApp Integration
  const sendOrderToWhatsApp = () => {
    if (!orderData.customerName || !orderData.phone) {
      alert('Por favor completa tus datos');
      return;
    }

    let message = `🔥 *NUEVO PEDIDO | LA PATA DEL LOBO* 🔥\n\n`;
    message += `📌 *Datos del Cliente:*\n`;
    message += `• Nombre: ${orderData.customerName}\n`;
    message += `• Teléfono: ${orderData.phone}\n\n`;
    message += `🍽️ *Pedido:*\n`;

    cart.forEach(item => {
      const product = products.find(p => p.id === item.productId);
      const emoji = product?.category === 'Sandwiches' ? '🥪' : '🍖';
      
      message += `• ${item.quantity}x ${item.name} ${emoji}\n`;
      
      if (item.selectedSauces && item.selectedSauces.length > 0) {
        message += `  - Salsas: ${item.selectedSauces.join(', ')}\n`;
      }
      if (item.deliveryDate) {
        message += `  - Fecha: ${item.deliveryDate}\n`;
      }
      if (item.deliveryAddress) {
        message += `  - Domicilio: ${item.deliveryAddress}\n`;
      }
      if (item.additionalNotes) {
        message += `  - Consulta: ${item.additionalNotes}\n`;
      }
      
      const isQuote = product?.category === 'Pierna de Cerdo';
      if (isQuote) {
        message += `  _(Aclaración: Este pedido es un presupuesto)_\n`;
      }
    });

    message += `\n💳 *Método de Pago:* ${orderData.paymentMethod.toUpperCase()}\n`;
    message += `✨ *TOTAL A PAGAR: $${cartTotal.toLocaleString()}*`;

    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/3834465044?text=${encodedMessage}`, '_blank');
    
    // Clear cart after sending
    setCart([]);
    setIsCheckoutOpen(false);
    setIsCartOpen(false);
  };

  // Admin Logic
  const handleAdminLogin = () => {
    if (adminPassword === 'lobo123') { // Simple password for demo
      setIsAdminAuthenticated(true);
    } else {
      alert('Contraseña incorrecta');
    }
  };

  const saveProducts = (newProducts: Product[]) => {
    setProducts(newProducts);
    localStorage.setItem('pata_del_lobo_products', JSON.stringify(newProducts));
  };

  const deleteProduct = (id: string) => {
    if (confirm('¿Estás seguro de eliminar este producto?')) {
      saveProducts(products.filter(p => p.id !== id));
    }
  };

  const handleProductSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const productData: Product = {
      id: editingProduct?.id || Math.random().toString(36).substr(2, 9),
      name: formData.get('name') as string,
      description: formData.get('description') as string,
      price: Number(formData.get('price')),
      image: formData.get('image') as string || 'https://picsum.photos/seed/food/400/300',
      category: formData.get('category') as Category,
      isCustomizable: formData.get('isCustomizable') === 'on',
      promoType: formData.get('promoType') as any,
      discountValue: Number(formData.get('discountValue')) || undefined
    };

    if (editingProduct) {
      saveProducts(products.map(p => p.id === editingProduct.id ? productData : p));
    } else {
      saveProducts([...products, productData]);
    }
    setEditingProduct(null);
    setIsAddingProduct(false);
  };

  // Filtered Products
  const filteredProducts = products.filter(p => 
    activeCategory === 'Todos' ? true : p.category === activeCategory
  );

  return (
    <div className={`min-h-screen ${isDarkMode ? 'dark bg-zinc-950 text-white' : 'bg-zinc-50 text-zinc-900'} font-sans`}>
      {/* Header */}
      <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-white/80 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-orange-600 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-orange-600/20">
            L
          </div>
          <h1 className="text-xl font-black tracking-tighter uppercase italic">La Pata del Lobo</h1>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={toggleTheme}
            className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button 
            onClick={() => setIsAdminOpen(true)}
            className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Settings size={20} />
          </button>
        </div>
      </header>

      {/* Hero / Category Slider */}
      <section className="px-4 py-6">
        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          {['Todos', 'Sandwiches', 'Pierna de Cerdo', 'Promociones'].map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat as any)}
              className={`px-5 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
                activeCategory === cat 
                  ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/30' 
                  : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Product List */}
      <main className="px-4 pb-32 grid grid-cols-1 gap-6">
        {filteredProducts.map((product) => (
          <motion.div 
            layout
            key={product.id}
            className="bg-white dark:bg-zinc-900 rounded-3xl overflow-hidden border border-zinc-100 dark:border-zinc-800 shadow-sm"
          >
            <div className="relative h-48">
              <img 
                src={product.image} 
                alt={product.name} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              {product.promoType && product.promoType !== 'none' && (
                <div className="absolute top-4 left-4 bg-orange-600 text-white text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
                  {product.promoType === '2x1' ? '2x1' : `${product.discountValue}% OFF`}
                </div>
              )}
            </div>
            <div className="p-5">
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-bold leading-tight text-zinc-900 dark:text-white">{product.name}</h3>
                <span className="text-orange-600 font-black text-xl">
                  {product.hasPriceOptions ? 'Consultar' : `$${calculatePrice(product)}`}
                </span>
              </div>
              <p className="text-zinc-500 dark:text-zinc-400 text-sm mb-4 line-clamp-2">
                {product.description}
              </p>
              <button 
                onClick={() => addToCart(product)}
                className="w-full bg-zinc-900 dark:bg-white dark:text-zinc-900 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform"
              >
                <Plus size={20} />
                {product.category === 'Pierna de Cerdo' ? 'Consultar' : 'Agregar al Carrito'}
              </button>
            </div>
          </motion.div>
        ))}
      </main>

      {/* Floating Cart Button */}
      <AnimatePresence>
        {cart.length > 0 && !isCartOpen && (
          <motion.button
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            onClick={() => setIsCartOpen(true)}
            className="fixed bottom-6 left-6 right-6 bg-orange-600 text-white py-5 rounded-3xl font-black text-lg flex items-center justify-between px-8 shadow-2xl shadow-orange-600/40 z-50"
          >
            <div className="flex items-center gap-3">
              <div className="bg-white/20 w-8 h-8 rounded-full flex items-center justify-center text-sm">
                {cart.reduce((acc, item) => acc + item.quantity, 0)}
              </div>
              {cart.some(item => {
                const p = products.find(prod => prod.id === item.productId);
                return p?.category === 'Pierna de Cerdo';
              }) ? 'Ver Consulta' : 'Ver Pedido'}
            </div>
            <span>${cartTotal}</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Cart Modal */}
      <AnimatePresence>
        {isCartOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center"
          >
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-t-[40px] sm:rounded-[40px] max-h-[90vh] flex flex-col overflow-hidden"
            >
              <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                <h2 className="text-2xl font-black italic uppercase tracking-tighter">Tu Carrito</h2>
                <button onClick={() => setIsCartOpen(false)} className="p-2 bg-zinc-100 dark:bg-zinc-800 rounded-full">
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {cart.length === 0 ? (
                  <div className="text-center py-12">
                    <ShoppingBag size={64} className="mx-auto text-zinc-200 mb-4" />
                    <p className="text-zinc-500">Tu carrito está vacío</p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="flex gap-4">
                      <img src={item.image} className="w-20 h-20 rounded-2xl object-cover" referrerPolicy="no-referrer" />
                      <div className="flex-1">
                        <div className="flex justify-between mb-1">
                          <h4 className="font-bold">{item.name}</h4>
                          <button onClick={() => removeFromCart(item.id)} className="text-zinc-400">
                            <Trash2 size={18} />
                          </button>
                        </div>
                        {item.selectedSauces && item.selectedSauces.length > 0 && (
                          <p className="text-xs text-zinc-500 mb-2">Salsas: {item.selectedSauces.join(', ')}</p>
                        )}
                        {item.deliveryDate && (
                          <p className="text-xs text-orange-600 font-bold mb-2">Entrega: {item.deliveryDate}</p>
                        )}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 bg-zinc-100 dark:bg-zinc-800 rounded-xl p-1">
                            <button onClick={() => updateQuantity(item.id, -1)} className="p-1"><Minus size={16} /></button>
                            <span className="font-bold text-sm w-4 text-center">{item.quantity}</span>
                            <button onClick={() => updateQuantity(item.id, 1)} className="p-1"><Plus size={16} /></button>
                          </div>
                          <span className="font-black text-orange-600">${item.price * item.quantity}</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-8 bg-zinc-50 dark:bg-zinc-800/50 border-t border-zinc-100 dark:border-zinc-800">
                <div className="flex justify-between items-center mb-6">
                  <span className="text-zinc-500 font-bold">Total a pagar</span>
                  <span className="text-3xl font-black text-orange-600">${cartTotal}</span>
                </div>
                <button 
                  disabled={cart.length === 0}
                  onClick={() => setIsCheckoutOpen(true)}
                  className="w-full bg-orange-600 text-white py-5 rounded-3xl font-black text-lg shadow-xl shadow-orange-600/30 disabled:opacity-50"
                >
                  {cart.some(item => {
                    const p = products.find(prod => prod.id === item.productId);
                    return p?.category === 'Pierna de Cerdo';
                  }) ? 'Continuar Consulta' : 'Continuar al Pago'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Customization Modal */}
      <AnimatePresence>
        {customizingProduct && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-[40px] max-h-[90vh] flex flex-col overflow-hidden"
            >
              <div className="p-8 overflow-y-auto flex-1 no-scrollbar">
                <h2 className="text-2xl font-black mb-2">Personaliza tu pedido</h2>
                <p className="text-zinc-500 text-sm mb-8">{customizingProduct.name}</p>

                <div className="space-y-6">
                  {customizingProduct.hasPriceOptions && customizingProduct.priceOptions && (
                    <div>
                      <label className="block text-sm font-black uppercase tracking-wider mb-4">Cantidad de Personas</label>
                      <div className="grid grid-cols-1 gap-2">
                        {customizingProduct.priceOptions.map(option => (
                          <button
                            key={option.label}
                            onClick={() => setSelectedPriceOption(option)}
                            className={`px-4 py-3 rounded-2xl text-sm font-bold border-2 transition-all flex justify-between items-center ${
                              selectedPriceOption?.label === option.label
                                ? 'border-orange-600 bg-orange-50 dark:bg-orange-900/20 text-orange-600'
                                : 'border-zinc-100 dark:border-zinc-800'
                            }`}
                          >
                            <span>{option.label}</span>
                            <span className="font-black">${option.price.toLocaleString()}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-black uppercase tracking-wider mb-4">Elige tus salsas</label>
                    <div className="grid grid-cols-2 gap-3">
                      {SAUCES.map(sauce => (
                        <button
                          key={sauce}
                          onClick={() => {
                            if (selectedSauces.includes(sauce)) {
                              setSelectedSauces(selectedSauces.filter(s => s !== sauce));
                            } else {
                              setSelectedSauces([...selectedSauces, sauce]);
                            }
                          }}
                          className={`px-4 py-3 rounded-2xl text-sm font-bold border-2 transition-all ${
                            selectedSauces.includes(sauce)
                              ? 'border-orange-600 bg-orange-50 dark:bg-orange-900/20 text-orange-600'
                              : 'border-zinc-100 dark:border-zinc-800'
                          }`}
                        >
                          {sauce}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-black uppercase tracking-wider mb-4 flex items-center gap-2">
                      <Calendar size={16} /> Fecha de Entrega <span className="text-orange-600">*</span>
                    </label>
                    <input 
                      type="date" 
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                      className="w-full bg-zinc-100 dark:bg-zinc-800 border-none rounded-2xl p-4 font-bold"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-black uppercase tracking-wider mb-4">Domicilio de Entrega</label>
                    <input 
                      type="text" 
                      placeholder="Calle, número, barrio..."
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      className="w-full bg-zinc-100 dark:bg-zinc-800 border-none rounded-2xl p-4 font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-black uppercase tracking-wider mb-4">Otras Consultas</label>
                    <textarea 
                      placeholder="¿Alguna aclaración o duda?"
                      value={additionalNotes}
                      onChange={(e) => setAdditionalNotes(e.target.value)}
                      className="w-full bg-zinc-100 dark:bg-zinc-800 border-none rounded-2xl p-4 font-bold h-24"
                    />
                  </div>

                  <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-2xl border border-orange-100 dark:border-orange-900/30">
                    <p className="text-xs text-orange-700 dark:text-orange-400 font-bold text-center italic">
                      ⚠️ Aclaración: Este pedido de Pierna de Cerdo se procesará como un presupuesto.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-8 bg-zinc-50 dark:bg-zinc-800/50 border-t border-zinc-100 dark:border-zinc-800 flex gap-4">
                <button 
                  onClick={() => setCustomizingProduct(null)}
                  className="flex-1 py-4 font-bold text-zinc-400"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleCustomizationSubmit}
                  className="flex-[2] bg-zinc-900 dark:bg-white dark:text-zinc-900 text-white py-4 rounded-2xl font-bold"
                >
                  {customizingProduct.category === 'Pierna de Cerdo' ? 'Confirmar Consulta' : 'Confirmar'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Checkout Modal */}
      <AnimatePresence>
        {isCheckoutOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-[40px] max-h-[90vh] flex flex-col overflow-hidden"
            >
              <div className="p-8 overflow-y-auto flex-1 no-scrollbar">
                <h2 className="text-2xl font-black mb-8 italic uppercase tracking-tighter">Finalizar Pedido</h2>
                
                <div className="space-y-6">
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-zinc-400 mb-2">Nombre Completo</label>
                  <input 
                    type="text" 
                    placeholder="Ej: Juan Pérez"
                    value={orderData.customerName}
                    onChange={(e) => setOrderData({...orderData, customerName: e.target.value})}
                    className="w-full bg-zinc-100 dark:bg-zinc-800 border-none rounded-2xl p-4 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-zinc-400 mb-2">Teléfono de Contacto</label>
                  <input 
                    type="tel" 
                    placeholder="Ej: 38384465044"
                    value={orderData.phone}
                    onChange={(e) => setOrderData({...orderData, phone: e.target.value})}
                    className="w-full bg-zinc-100 dark:bg-zinc-800 border-none rounded-2xl p-4 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-zinc-400 mb-2">Forma de Pago</label>
                  <div className="grid grid-cols-1 gap-2">
                    {['efectivo', 'transferencia', 'mercado pago'].map(method => (
                      <button
                        key={method}
                        onClick={() => setOrderData({...orderData, paymentMethod: method as any})}
                        className={`p-4 rounded-2xl text-left font-bold border-2 transition-all flex items-center justify-between ${
                          orderData.paymentMethod === method
                            ? 'border-orange-600 bg-orange-50 dark:bg-orange-900/20 text-orange-600'
                            : 'border-zinc-100 dark:border-zinc-800'
                        }`}
                      >
                        <span className="capitalize">{method}</span>
                        {orderData.paymentMethod === method && <CheckCircle2 size={20} />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-8 bg-zinc-50 dark:bg-zinc-800/50 border-t border-zinc-100 dark:border-zinc-800 flex flex-col gap-3">
                <button 
                  onClick={sendOrderToWhatsApp}
                  className="w-full bg-green-600 text-white py-5 rounded-3xl font-black text-lg shadow-xl shadow-green-600/30 flex items-center justify-center gap-2"
                >
                  Enviar por WhatsApp
                </button>
                <button 
                  onClick={() => setIsCheckoutOpen(false)}
                  className="w-full py-4 font-bold text-zinc-400"
                >
                  Volver al carrito
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Admin Panel */}
      <AnimatePresence>
        {isAdminOpen && (
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="fixed inset-0 z-[100] bg-white dark:bg-zinc-950 flex flex-col"
          >
            <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button onClick={() => {
                  setIsAdminOpen(false);
                  setIsAdminAuthenticated(false);
                  setEditingProduct(null);
                  setIsAddingProduct(false);
                }} className="p-2 bg-zinc-100 dark:bg-zinc-800 rounded-full">
                  <ArrowLeft size={24} />
                </button>
                <h2 className="text-2xl font-black italic uppercase tracking-tighter">Panel de Control</h2>
              </div>
            </div>

            {!isAdminAuthenticated ? (
              <div className="flex-1 flex items-center justify-center p-8">
                <div className="w-full max-w-sm text-center">
                  <Settings size={64} className="mx-auto text-orange-600 mb-6" />
                  <h3 className="text-xl font-bold mb-6">Acceso Restringido</h3>
                  <input 
                    type="password" 
                    placeholder="Contraseña"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full bg-zinc-100 dark:bg-zinc-800 border-none rounded-2xl p-5 font-bold mb-4 text-center"
                  />
                  <button 
                    onClick={handleAdminLogin}
                    className="w-full bg-zinc-900 dark:bg-white dark:text-zinc-900 text-white py-5 rounded-2xl font-bold"
                  >
                    Ingresar
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-6">
                {editingProduct || isAddingProduct ? (
                  <form onSubmit={handleProductSubmit} className="space-y-6 max-w-lg mx-auto">
                    <h3 className="text-xl font-bold mb-8">{editingProduct ? 'Editar Producto' : 'Nuevo Producto'}</h3>
                    
                    <div>
                      <label className="block text-xs font-black uppercase text-zinc-400 mb-2">Nombre</label>
                      <input name="name" defaultValue={editingProduct?.name} required className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-4 font-bold" />
                    </div>

                    <div>
                      <label className="block text-xs font-black uppercase text-zinc-400 mb-2">Descripción</label>
                      <textarea name="description" defaultValue={editingProduct?.description} required className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-4 font-bold h-24" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-black uppercase text-zinc-400 mb-2">Precio ($)</label>
                        <input name="price" type="number" defaultValue={editingProduct?.price} required className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-4 font-bold" />
                      </div>
                      <div>
                        <label className="block text-xs font-black uppercase text-zinc-400 mb-2">Categoría</label>
                        <select name="category" defaultValue={editingProduct?.category || 'Sandwiches'} className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-4 font-bold appearance-none">
                          <option value="Sandwiches">Sandwiches</option>
                          <option value="Pierna de Cerdo">Pierna de Cerdo</option>
                          <option value="Promociones">Promociones</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-black uppercase text-zinc-400 mb-2">URL Imagen</label>
                      <div className="flex gap-2">
                        <input name="image" defaultValue={editingProduct?.image} placeholder="https://..." className="flex-1 bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-4 font-bold" />
                        <div className="w-14 h-14 bg-zinc-100 dark:bg-zinc-800 rounded-2xl flex items-center justify-center overflow-hidden">
                          <ImageIcon size={24} className="text-zinc-400" />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-4 bg-zinc-100 dark:bg-zinc-800 rounded-2xl">
                      <input type="checkbox" name="isCustomizable" defaultChecked={editingProduct?.isCustomizable} className="w-6 h-6 rounded accent-orange-600" />
                      <label className="font-bold">¿Es personalizable? (Salsas/Fecha)</label>
                    </div>

                    <div className="p-6 bg-orange-50 dark:bg-orange-900/10 rounded-3xl border border-orange-100 dark:border-orange-900/20">
                      <label className="block text-xs font-black uppercase text-orange-600 mb-4">Promociones</label>
                      <div className="space-y-4">
                        <select name="promoType" defaultValue={editingProduct?.promoType || 'none'} className="w-full bg-white dark:bg-zinc-900 rounded-xl p-3 font-bold">
                          <option value="none">Sin promoción</option>
                          <option value="percentage">Descuento %</option>
                          <option value="2x1">Promoción 2x1</option>
                        </select>
                        <input name="discountValue" type="number" placeholder="% de descuento" defaultValue={editingProduct?.discountValue} className="w-full bg-white dark:bg-zinc-900 rounded-xl p-3 font-bold" />
                      </div>
                    </div>

                    <div className="flex gap-4 pt-6">
                      <button 
                        type="button"
                        onClick={() => { setEditingProduct(null); setIsAddingProduct(false); }}
                        className="flex-1 py-4 font-bold text-zinc-400"
                      >
                        Cancelar
                      </button>
                      <button 
                        type="submit"
                        className="flex-[2] bg-orange-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2"
                      >
                        <Save size={20} />
                        Guardar Cambios
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <h3 className="text-xl font-bold">Gestionar Productos</h3>
                      <button 
                        onClick={() => setIsAddingProduct(true)}
                        className="bg-zinc-900 dark:bg-white dark:text-zinc-900 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 text-sm"
                      >
                        <PlusCircle size={18} />
                        Nuevo
                      </button>
                    </div>

                    <div className="grid gap-4">
                      {products.map(p => (
                        <div key={p.id} className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-100 dark:border-zinc-800 flex items-center gap-4">
                          <img src={p.image} className="w-16 h-16 rounded-xl object-cover" referrerPolicy="no-referrer" />
                          <div className="flex-1">
                            <h4 className="font-bold text-sm">{p.name}</h4>
                            <p className="text-orange-600 font-black text-sm">${p.price}</p>
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => setEditingProduct(p)} className="p-2 bg-zinc-50 dark:bg-zinc-800 rounded-lg text-zinc-600 dark:text-zinc-400">
                              <Edit size={18} />
                            </button>
                            <button onClick={() => deleteProduct(p.id)} className="p-2 bg-red-50 dark:bg-red-900/20 rounded-lg text-red-600">
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
