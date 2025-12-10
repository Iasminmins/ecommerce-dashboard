import { db } from '@/lib/firebase';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { DashboardSummary, SalesByPeriod, TopProduct, CustomerActivity } from '@/types';

export const firebaseApi = {
  async getSummary(): Promise<DashboardSummary> {
    const ordersSnapshot = await getDocs(collection(db, 'orders'));
    const customersSnapshot = await getDocs(collection(db, 'customers'));

    let totalSales = 0;
    let completedOrders = 0;
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    let thisMonthSales = 0;
    let lastMonthSales = 0;

    ordersSnapshot.forEach(doc => {
      const order = doc.data();
      const orderDate = order.orderDate?.toDate ? order.orderDate.toDate() : new Date(order.orderDate);
      
      if (order.status === 'Completed') {
        totalSales += order.totalAmount;
        completedOrders++;
        
        if (orderDate >= thisMonth) {
          thisMonthSales += order.totalAmount;
        } else if (orderDate >= lastMonth && orderDate < thisMonth) {
          lastMonthSales += order.totalAmount;
        }
      }
    });

    const totalOrders = ordersSnapshot.size;
    const activeCustomers = customersSnapshot.docs.filter(doc => doc.data().isActive).length;
    const salesGrowth = lastMonthSales > 0 
      ? ((thisMonthSales - lastMonthSales) / lastMonthSales) * 100 
      : 0;

    const newCustomers = customersSnapshot.docs.filter(doc => {
      const created = doc.data().createdAt?.toDate ? doc.data().createdAt.toDate() : new Date();
      return created >= thisMonth;
    }).length;

    return {
      totalSales,
      totalOrders,
      averageTicket: totalOrders > 0 ? totalSales / totalOrders : 0,
      activeCustomers,
      salesGrowth: Math.round(salesGrowth * 100) / 100,
      newCustomers
    };
  },

  async getSalesByPeriod(months: number = 6): Promise<SalesByPeriod[]> {
    const ordersSnapshot = await getDocs(collection(db, 'orders'));
    const salesByMonth: { [key: string]: { total: number; count: number } } = {};

    const now = new Date();
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
      salesByMonth[key] = { total: 0, count: 0 };
    }

    ordersSnapshot.forEach(doc => {
      const order = doc.data();
      const orderDate = order.orderDate?.toDate ? order.orderDate.toDate() : new Date(order.orderDate);
      const key = orderDate.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
      
      if (salesByMonth[key]) {
        salesByMonth[key].total += order.totalAmount;
        salesByMonth[key].count++;
      }
    });

    return Object.entries(salesByMonth).map(([period, data]) => ({
      period: period.charAt(0).toUpperCase() + period.slice(1),
      total: Math.round(data.total),
      orderCount: data.count
    }));
  },

  async getTopProducts(top: number = 10): Promise<TopProduct[]> {
    const ordersSnapshot = await getDocs(collection(db, 'orders'));
    const productStats: { [key: string]: TopProduct } = {};

    ordersSnapshot.forEach(doc => {
      const order = doc.data();
      if (order.items) {
        order.items.forEach((item: any) => {
          const key = item.productName;
          if (!productStats[key]) {
            productStats[key] = {
              productId: item.productId || 0,
              productName: item.productName,
              category: item.category,
              quantitySold: 0,
              revenue: 0
            };
          }
          productStats[key].quantitySold += item.quantity;
          productStats[key].revenue += item.quantity * item.unitPrice;
        });
      }
    });

    return Object.values(productStats)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, top);
  },

  async getActiveCustomers(top: number = 10): Promise<CustomerActivity[]> {
    const ordersSnapshot = await getDocs(collection(db, 'orders'));
    const customersSnapshot = await getDocs(collection(db, 'customers'));
    
    const customerMap: { [id: string]: string } = {};
    customersSnapshot.forEach(doc => {
      customerMap[doc.id] = doc.data().name;
    });

    const customerStats: { [key: string]: CustomerActivity } = {};

    ordersSnapshot.forEach(doc => {
      const order = doc.data();
      const customerId = order.customerId;
      const orderDate = order.orderDate?.toDate ? order.orderDate.toDate() : new Date(order.orderDate);
      
      if (!customerStats[customerId]) {
        customerStats[customerId] = {
          customerId: customerId,
          customerName: customerMap[customerId] || 'Cliente',
          totalOrders: 0,
          totalSpent: 0,
          lastPurchase: orderDate.toISOString()
        };
      }
      customerStats[customerId].totalOrders++;
      customerStats[customerId].totalSpent += order.totalAmount;
      
      if (orderDate > new Date(customerStats[customerId].lastPurchase)) {
        customerStats[customerId].lastPurchase = orderDate.toISOString();
      }
    });

    return Object.values(customerStats)
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, top);
  }
};
