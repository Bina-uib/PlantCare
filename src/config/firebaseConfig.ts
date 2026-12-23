
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyDEr4P-FM-_3ihoNdDqzV51jzra8luxEQg',
  authDomain: 'plantcare-81d63.firebaseapp.com',
  projectId: 'plantcare-81d63',
  storageBucket: 'plantcare-81d63.firebasestorage.app',
  messagingSenderId: '368359243242',
  appId: '1:368359243242:web:d2535f0a984bcd63c2c693',
  measurementId: 'G-K9Y2EG1TXG',
};

const app = getApps().length === 0
  ? initializeApp(firebaseConfig)
  : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
