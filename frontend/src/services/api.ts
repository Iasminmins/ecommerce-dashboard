import axios from 'axios';
import { DashboardSummary, SalesByPeriod, TopProduct, CustomerActivity } from '@/types';

const API_BASE = 'http://localhost:5000/api';

export const api = {
  async getSummary(): Promise<DashboardSummary> {
    const { data } = await axios.get(`${API_BASE}/dashboard/summary`);
    return data;
  },

  async getSalesByPeriod(months: number = 6): Promise<SalesByPeriod[]> {
    const { data } = await axios.get(`${API_BASE}/dashboard/sales-by-period?months=${months}`);
    return data;
  },

  async getTopProducts(top: number = 10): Promise<TopProduct[]> {
    const { data } = await axios.get(`${API_BASE}/dashboard/top-products?top=${top}`);
    return data;
  },

  async getActiveCustomers(top: number = 10): Promise<CustomerActivity[]> {
    const { data } = await axios.get(`${API_BASE}/dashboard/active-customers?top=${top}`);
    return data;
  }
};
