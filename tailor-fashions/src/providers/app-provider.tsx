import { QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { useEffect, useRef, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import type { Unsubscribe } from 'firebase/firestore';

import { queryClient } from '@/src/lib/query-client';
import { AuthProvider } from '@/src/contexts/auth-context';
import { firebaseReady } from '@/src/lib/firebase';
import { useAuthStore } from '@/src/stores/auth-store';
import { useCustomerStore } from '@/src/store/customerStore';
import {
  subscribeCustomerIdentity,
  subscribeCustomerMarketplace,
  subscribeCustomerNotifications,
  subscribeCustomerMeasurements,
  subscribeCustomerOrders,
  subscribeCustomerReviews,
} from '@/src/services/customer-data.service';

function CustomerDataHydrator() {
  const authUid = useAuthStore((state) => state.firebaseUid ?? state.profile?.uid);
  const profile = useAuthStore((state) => state.profile);
  const resetCustomerData = useCustomerStore((state) => state.resetCustomerData);
  const setCustomerIdentity = useCustomerStore((state) => state.setCustomerIdentity);
  const setMarketplaceFeed = useCustomerStore((state) => state.setMarketplaceFeed);
  const setOrders = useCustomerStore((state) => state.setOrders);
  const setMeasurementProfiles = useCustomerStore((state) => state.setMeasurementProfiles);
  const setReviews = useCustomerStore((state) => state.setReviews);
  const setNotifications = useCustomerStore((state) => state.setNotifications);
  const setWishlist = useCustomerStore((state) => state.setWishlist);
  const customerIdentityRef = useRef<Unsubscribe | null>(null);
  const marketplaceRef = useRef<Unsubscribe | null>(null);
  const ordersRef = useRef<Unsubscribe | null>(null);
  const measurementsRef = useRef<Unsubscribe | null>(null);
  const reviewsRef = useRef<Unsubscribe | null>(null);
  const notificationsRef = useRef<Unsubscribe | null>(null);

  useEffect(() => {
    const cleanup = () => {
      customerIdentityRef.current?.();
      marketplaceRef.current?.();
      ordersRef.current?.();
      measurementsRef.current?.();
      reviewsRef.current?.();
      notificationsRef.current?.();
      customerIdentityRef.current = null;
      marketplaceRef.current = null;
      ordersRef.current = null;
      measurementsRef.current = null;
      reviewsRef.current = null;
      notificationsRef.current = null;
    };

    if (!firebaseReady || !authUid) {
      cleanup();
      resetCustomerData();
      if (profile) {
        setCustomerIdentity({
          customerId: profile.uid,
          customerName: profile.fullName,
          customerPhotoURL: profile.photoURL ?? null,
        });
      }
      return cleanup;
    }

    resetCustomerData();
    setCustomerIdentity({
      customerId: authUid,
      customerName: profile?.fullName ?? undefined,
      customerPhotoURL: profile?.photoURL ?? null,
    });

    customerIdentityRef.current = subscribeCustomerIdentity(authUid, (nextIdentity) => {
      setCustomerIdentity(nextIdentity);
      if (Array.isArray(nextIdentity.wishlist)) {
        setWishlist(nextIdentity.wishlist);
      }
    });

    marketplaceRef.current = subscribeCustomerMarketplace(({ dresses, tailors }) => {
      setMarketplaceFeed({ dresses, tailors });
    });

    ordersRef.current = subscribeCustomerOrders(authUid, (orders) => {
      setOrders(orders);
    });

    measurementsRef.current = subscribeCustomerMeasurements(authUid, (profiles) => {
      setMeasurementProfiles(profiles);
    });

    reviewsRef.current = subscribeCustomerReviews(authUid, (items) => {
      setReviews(items);
    });

    notificationsRef.current = subscribeCustomerNotifications(authUid, (items) => {
      setNotifications(items);
    });

    return cleanup;
  }, [
    authUid,
    marketplaceRef,
    measurementsRef,
    ordersRef,
    profile,
    resetCustomerData,
    reviewsRef,
    notificationsRef,
    setCustomerIdentity,
    setMarketplaceFeed,
    setMeasurementProfiles,
    setNotifications,
    setOrders,
    setReviews,
    setWishlist,
  ]);

  return null;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const scheme = useColorScheme();

  useEffect(() => {
    const handler = (event: PromiseRejectionEvent) => {
      const message = String(event?.reason?.message ?? event?.reason ?? '');
      if (message.includes('Unable to activate keep awake')) {
        event?.preventDefault?.();
      }
    };

    if (typeof globalThis.addEventListener === 'function') {
      globalThis.addEventListener('unhandledrejection', handler);
      return () => {
        globalThis.removeEventListener?.('unhandledrejection', handler);
      };
    }

    const previous = globalThis.onunhandledrejection;
    globalThis.onunhandledrejection = handler;
    return () => {
      globalThis.onunhandledrejection = previous;
    };
  }, []);

  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <CustomerDataHydrator />
          {children}
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
