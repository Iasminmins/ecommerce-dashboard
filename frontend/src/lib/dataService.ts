import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, doc, orderBy } from 'firebase/firestore';

// Hook para usar com companyId
export const getCompanyCollection = (collectionName: string, companyId: string) => {
  return query(
    collection(db, collectionName),
    where('companyId', '==', companyId)
  );
};

// Produtos
export const fetchProducts = async (companyId: string) => {
  const q = getCompanyCollection('products', companyId);
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const addProduct = async (companyId: string, data: any) => {
  return await addDoc(collection(db, 'products'), { ...data, companyId, createdAt: new Date() });
};

export const updateProduct = async (productId: string, data: any) => {
  return await updateDoc(doc(db, 'products', productId), { ...data, updatedAt: new Date() });
};

export const deleteProduct = async (productId: string) => {
  return await deleteDoc(doc(db, 'products', productId));
};

// Clientes
export const fetchCustomers = async (companyId: string) => {
  const q = getCompanyCollection('customers', companyId);
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const addCustomer = async (companyId: string, data: any) => {
  return await addDoc(collection(db, 'customers'), { ...data, companyId, createdAt: new Date() });
};

export const updateCustomer = async (customerId: string, data: any) => {
  return await updateDoc(doc(db, 'customers', customerId), { ...data, updatedAt: new Date() });
};

export const deleteCustomer = async (customerId: string) => {
  return await deleteDoc(doc(db, 'customers', customerId));
};

// Pedidos
export const fetchOrders = async (companyId: string) => {
  const q = getCompanyCollection('orders', companyId);
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const addOrder = async (companyId: string, data: any) => {
  return await addDoc(collection(db, 'orders'), { ...data, companyId, createdAt: new Date() });
};

export const updateOrder = async (orderId: string, data: any) => {
  return await updateDoc(doc(db, 'orders', orderId), { ...data, updatedAt: new Date() });
};
