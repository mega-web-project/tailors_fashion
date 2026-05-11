import { doc, serverTimestamp, setDoc, updateDoc, increment } from 'firebase/firestore';

import { getFirebaseFirestore, firebaseReady } from '@/src/lib/firebase';

function requireDb() {
  const db = getFirebaseFirestore();
  if (!db || !firebaseReady) {
    throw new Error('Firestore is not configured.');
  }
  return db;
}

export function calculateCommission(amount: number, rate: number) {
  const commission = Math.round(amount * rate * 100) / 100;
  const vendorShare = Math.round((amount - commission) * 100) / 100;
  return { commission, vendorShare };
}

export async function recordCommissionSale(params: {
  orderId: string;
  vendorId: string;
  amount: number;
  commissionRate: number;
  currency: string;
}) {
  const db = requireDb();
  const { commission, vendorShare } = calculateCommission(params.amount, params.commissionRate);

  await setDoc(doc(db, 'commissions', params.orderId), {
    orderId: params.orderId,
    vendorId: params.vendorId,
    amount: params.amount,
    commission,
    vendorShare,
    currency: params.currency,
    status: 'pending',
    createdAt: serverTimestamp(),
  });

  await updateDoc(doc(db, 'vendors', params.vendorId), {
    pendingBalance: increment(vendorShare),
    platformRevenue: increment(commission),
  });

  return { commission, vendorShare };
}
