'use client';

import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, deleteDoc, doc } from 'firebase/firestore';

const PRODUCTS = [
  { name: 'iPhone 15 Pro', description: 'Smartphone Apple com chip A17 Pro', category: 'Eletrônicos', price: 7999, stock: 50, status: 'active', totalSold: 45 },
  { name: 'Samsung Galaxy S24', description: 'Smartphone Samsung com Galaxy AI', category: 'Eletrônicos', price: 5499, stock: 75, status: 'active', totalSold: 32 },
  { name: 'MacBook Air M3', description: 'Notebook Apple com chip M3', category: 'Computadores', price: 12999, stock: 30, status: 'active', totalSold: 18 },
  { name: 'Dell XPS 15', description: 'Notebook premium Dell', category: 'Computadores', price: 9500, stock: 25, status: 'active', totalSold: 12 },
  { name: 'AirPods Pro 2', description: 'Fones de ouvido sem fio Apple', category: 'Acessórios', price: 1899, stock: 100, status: 'active', totalSold: 89 },
  { name: 'Sony WH-1000XM5', description: 'Headphone com cancelamento de ruído', category: 'Acessórios', price: 2299, stock: 0, status: 'out_of_stock', totalSold: 25 },
  { name: 'iPad Pro 12.9', description: 'Tablet Apple com chip M2', category: 'Tablets', price: 10499, stock: 40, status: 'active', totalSold: 15 },
  { name: 'Samsung Tab S9', description: 'Tablet Samsung premium', category: 'Tablets', price: 6999, stock: 45, status: 'active', totalSold: 22 },
  { name: 'Apple Watch Series 9', description: 'Smartwatch Apple', category: 'Wearables', price: 3999, stock: 80, status: 'active', totalSold: 67 },
  { name: 'Galaxy Watch 6', description: 'Smartwatch Samsung', category: 'Wearables', price: 2499, stock: 5, status: 'active', totalSold: 34 }
];

const CUSTOMERS = [
  { name: 'João Silva', email: 'joao@email.com', phone: '(11) 99999-1111', isActive: true, totalSpent: 89500, totalOrders: 12 },
  { name: 'Maria Santos', email: 'maria@email.com', phone: '(11) 99999-2222', isActive: true, totalSpent: 72300, totalOrders: 9 },
  { name: 'Pedro Oliveira', email: 'pedro@email.com', phone: '(21) 99999-3333', isActive: true, totalSpent: 65000, totalOrders: 8 },
  { name: 'Ana Costa', email: 'ana@email.com', phone: '(31) 99999-4444', isActive: true, totalSpent: 58200, totalOrders: 7 },
  { name: 'Carlos Ferreira', email: 'carlos@email.com', phone: '(41) 99999-5555', isActive: true, totalSpent: 45800, totalOrders: 6 },
  { name: 'Lucia Almeida', email: 'lucia@email.com', phone: '(51) 99999-6666', isActive: false, totalSpent: 38900, totalOrders: 5 },
  { name: 'Roberto Lima', email: 'roberto@email.com', phone: '(61) 99999-7777', isActive: true, totalSpent: 35600, totalOrders: 5 },
  { name: 'Fernanda Souza', email: 'fernanda@email.com', phone: '(71) 99999-8888', isActive: true, totalSpent: 28400, totalOrders: 4 },
  { name: 'Ricardo Mendes', email: 'ricardo@email.com', phone: '(81) 99999-9999', isActive: true, totalSpent: 24500, totalOrders: 4 },
  { name: 'Patricia Rocha', email: 'patricia@email.com', phone: '(91) 99999-0000', isActive: true, totalSpent: 18900, totalOrders: 3 }
];

export async function seedFirebase() {
  console.log('🔥 Iniciando população do Firebase...');
  
  try {
    // Adicionar Produtos
    console.log('📦 Adicionando produtos...');
    const productIds: string[] = [];
    const productData: any[] = [];
    for (const product of PRODUCTS) {
      const docRef = await addDoc(collection(db, 'products'), { ...product, createdAt: new Date(), imageUrl: '' });
      productIds.push(docRef.id);
      productData.push({ id: docRef.id, ...product });
    }
    console.log(`✅ ${PRODUCTS.length} produtos adicionados`);

    // Adicionar Clientes
    console.log('👥 Adicionando clientes...');
    const customerIds: string[] = [];
    const customerData: any[] = [];
    for (const customer of CUSTOMERS) {
      const docRef = await addDoc(collection(db, 'customers'), { ...customer, createdAt: new Date(), lastPurchaseAt: new Date() });
      customerIds.push(docRef.id);
      customerData.push({ id: docRef.id, ...customer });
    }
    console.log(`✅ ${CUSTOMERS.length} clientes adicionados`);

    // Gerar Pedidos realistas
    console.log('🛒 Gerando pedidos...');
    const paymentMethods = ['Cartão de Crédito', 'PIX', 'Boleto', 'Cartão de Débito'];
    const statuses = ['Completed', 'Completed', 'Completed', 'Completed', 'Pending', 'Shipped', 'Cancelled'];
    let orderCount = 0;

    for (let month = 5; month >= 0; month--) {
      const ordersThisMonth = Math.floor(Math.random() * 15) + 20;
      
      for (let i = 0; i < ordersThisMonth; i++) {
        const customerIndex = Math.floor(Math.random() * customerIds.length);
        const customerId = customerIds[customerIndex];
        const customer = customerData[customerIndex];
        
        const orderDate = new Date();
        orderDate.setMonth(orderDate.getMonth() - month);
        orderDate.setDate(Math.floor(Math.random() * 28) + 1);

        const itemCount = Math.floor(Math.random() * 3) + 1;
        const items: any[] = [];
        let total = 0;
        const usedProducts = new Set<number>();

        for (let j = 0; j < itemCount; j++) {
          let productIndex = Math.floor(Math.random() * productData.length);
          while (usedProducts.has(productIndex)) {
            productIndex = Math.floor(Math.random() * productData.length);
          }
          usedProducts.add(productIndex);
          
          const product = productData[productIndex];
          const qty = Math.floor(Math.random() * 2) + 1;
          items.push({
            productId: product.id,
            productName: product.name,
            category: product.category,
            quantity: qty,
            unitPrice: product.price
          });
          total += product.price * qty;
        }

        await addDoc(collection(db, 'orders'), {
          customerId,
          customerName: customer.name,
          customerEmail: customer.email,
          orderDate,
          totalAmount: total,
          status: statuses[Math.floor(Math.random() * statuses.length)],
          paymentMethod: paymentMethods[Math.floor(Math.random() * paymentMethods.length)],
          items,
          createdAt: new Date()
        });
        orderCount++;
      }
    }
    console.log(`✅ ${orderCount} pedidos gerados`);
    console.log('🎉 Firebase populado com sucesso!');
    return true;
  } catch (error) {
    console.error('❌ Erro ao popular Firebase:', error);
    return false;
  }
}

export async function clearFirebase() {
  const collections = ['products', 'customers', 'orders'];
  for (const col of collections) {
    const snapshot = await getDocs(collection(db, col));
    for (const docSnap of snapshot.docs) {
      await deleteDoc(doc(db, col, docSnap.id));
    }
  }
  console.log('🗑️ Dados limpos!');
}
