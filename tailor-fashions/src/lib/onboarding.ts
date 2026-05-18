import type { AppUserProfile, OnboardingStatus, UserRole } from '@/src/types/domain';

const CUSTOMER_RESUME_STEP_BY_STATUS: Partial<Record<OnboardingStatus, number>> = {
  new: 0,
  customer_profile: 0,
  customer_styles: 1,
  customer_measurements: 2,
  customer_delivery: 3,
  customer_personalized: 4,
  complete: 4,
};

const VENDOR_RESUME_STEP_BY_STATUS: Partial<Record<OnboardingStatus, number>> = {
  new: 0,
  vendor_business: 0,
  vendor_portfolio: 1,
  vendor_services: 2,
  vendor_availability: 3,
  vendor_payment: 4,
  vendor_store: 5,
  complete: 6,
};

export function getPostAuthRoute(profile: AppUserProfile | null | undefined) {
  if (!profile) {
    return '/login';
  }

  if (profile.role === 'vendor') {
    return '/tailor-home';
  }

  return '/home';
}

export function getOnboardingRouteForRole(role: UserRole | null | undefined) {
  return role === 'vendor' ? '/vendor' : '/customer';
}

export function getOnboardingResumeStep(profile: AppUserProfile | null | undefined) {
  if (!profile) {
    return 0;
  }

  if (profile.role === 'vendor') {
    return VENDOR_RESUME_STEP_BY_STATUS[profile.onboardingStatus] ?? 0;
  }

  return CUSTOMER_RESUME_STEP_BY_STATUS[profile.onboardingStatus] ?? 0;
}

export function getOnboardingResetStatus(role: UserRole | null | undefined): OnboardingStatus {
  return role === 'vendor' ? 'vendor_business' : 'customer_profile';
}
