// Firebase Configuration - Firestore Only (sem Auth para compatibilidade com Node 22)
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBYxcGhQMNAqzo-jhyO6grKercnI_F5jZA",
  authDomain: "projeto-e-commerce-81db5.firebaseapp.com",
  projectId: "projeto-e-commerce-81db5",
  storageBucket: "projeto-e-commerce-81db5.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export default app;
