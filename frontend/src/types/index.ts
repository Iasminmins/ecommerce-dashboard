export interface DashboardSummary {
  totalSales: number;
  totalOrders: number;
  averageTicket: number;
  activeCustomers: number;
  salesGrowth: number;
  newCustomers: number;
}

export interface SalesByPeriod {
  period: string;
  total: number;
  orderCount: number;
}

export interface TopProduct {
  productId: number;
  productName: string;
  category: string;
  quantitySold: number;
  revenue: number;
}

export interface CustomerActivity {
  customerId: number;
  customerName: string;
  totalOrders: number;
  totalSpent: number;
  lastPurchase: string;
}
