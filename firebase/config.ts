import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// These values come from your Firebase project settings.
// For Expo with the Firebase JS SDK, this web config is the correct one to use.
const firebaseConfig = {
  apiKey: 'AIzaSyBBSJEbWCtYE3TCHILu5Vqkm-gKTn-mQ8s',
  authDomain: 'leadred-bcf1a.firebaseapp.com',
  projectId: 'leadred-bcf1a',
  storageBucket: 'leadred-bcf1a.firebasestorage.app',
  messagingSenderId: '158880150450',
  appId: '1:158880150450:web:8bd19cfa2272209c316aab',
};

// Initialize the shared Firebase app instance once.
const app = initializeApp(firebaseConfig);

// Export Firestore for database reads/writes and Auth for login/signup later.
export const db = getFirestore(app);
export const auth = getAuth(app);
