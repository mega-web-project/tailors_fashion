import { useState } from 'react';

import { authenticateBiometrically, isBiometricAvailable } from '@/src/services/auth.service';

export function useBiometricAuth() {
  const [busy, setBusy] = useState(false);

  const checkAvailability = async () => {
    return isBiometricAvailable();
  };

  const unlock = async () => {
    try {
      setBusy(true);
      return await authenticateBiometrically();
    } finally {
      setBusy(false);
    }
  };

  return { busy, checkAvailability, unlock };
}
