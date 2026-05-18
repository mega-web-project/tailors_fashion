export type UserRole = 'customer' | 'vendor' | 'admin';
export type VendorRole = 'tailor' | 'fashion_designer' | 'dressmaker' | 'seamstress' | 'hair_stylist';
export type AuthProviderId =
  | 'password'
  | 'phone'
  | 'google'
  | 'apple'
  | 'facebook'
  | 'custom';

export type OnboardingStatus =
  | 'new'
  | 'customer_profile'
  | 'customer_styles'
  | 'customer_measurements'
  | 'customer_delivery'
  | 'customer_personalized'
  | 'vendor_business'
  | 'vendor_portfolio'
  | 'vendor_services'
  | 'vendor_availability'
  | 'vendor_payment'
  | 'vendor_store'
  | 'complete';

export interface CustomerOnboardingDraft {
  profileForm?: {
    fullName?: string;
    gender?: string;
    dateOfBirth?: string;
    country?: string;
    city?: string;
    language?: string;
  };
  styleSelections?: string[];
  colorSelections?: string[];
  eventSelections?: string[];
  preferenceSelections?: string[];
  measurements?: Record<string, string>;
  addressForm?: {
    street?: string;
    city?: string;
    region?: string;
    instructions?: string;
  };
  photoURL?: string | null;
}

export interface VendorOnboardingDraft {
  form?: {
    businessName?: string;
    bio?: string;
    experience?: string;
    category?: string;
    genderSpecialization?: string;
    location?: string;
    startingPrice?: string;
    deliveryDuration?: string;
    rushFee?: string;
    coverageArea?: string;
    pickupOptions?: string;
    storeDescription?: string;
    socialLinks?: string;
  };
  logoUrl?: string | null;
  bannerUrl?: string | null;
  portfolio?: string[];
  workingDays?: string[];
  services?: string[];
  payments?: string[];
  kycUris?: string[];
}

export interface OnboardingDraft {
  customer?: CustomerOnboardingDraft;
  vendor?: VendorOnboardingDraft;
}

export interface AppUserProfile {
  uid: string;
  fullName: string;
  username: string;
  email: string | null;
  phoneNumber: string | null;
  role: UserRole;
  vendorRole?: VendorRole;
  country: string;
  gender?: string;
  photoURL?: string | null;
  onboardingDraft?: OnboardingDraft;
  onboardingStatus: OnboardingStatus;
  profileComplete: boolean;
  createdAt: string;
  updatedAt: string;
  rememberMe?: boolean;
  biometricEnabled?: boolean;
  isOnline?: boolean;
  lastSeenAt?: string | null;
  chatPresence?: {
    isOnline?: boolean;
    lastSeenAt?: string | null;
    typing?: boolean;
    updatedAt?: string | null;
  };
}

export interface MeasurementProfile {
  id: string;
  label: string;
  chest?: number;
  waist?: number;
  hip?: number;
  shoulder?: number;
  sleeve?: number;
  height?: number;
  weight?: number;
  bust?: number;
  neck?: number;
  inseam?: number;
  dressLength?: number;
  privacyMode: 'private' | 'shared-with-vendors';
  updatedAt: string;
}

export interface VendorPortfolioItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  thumbnailUrl?: string;
  title?: string;
  tags: string[];
  featured: boolean;
  createdAt: string;
}

export interface CommissionSettings {
  commissionRate: number;
  currency: string;
  payoutDelayDays: number;
  escrowEnabled: boolean;
  updatedAt: string;
}

export interface VendorPublicProfile {
  uid: string;
  businessName: string;
  brandName: string;
  bio: string;
  category: string;
  location: string;
  rating: number;
  reviewCount: number;
  responseTimeHours: number;
  startingPrice: number;
  deliveryDuration: string;
  coverImage?: string | null;
  logo?: string | null;
  verified: boolean;
  featured: boolean;
}

export interface ProductListing {
  id: string;
  vendorId: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  category: string;
  type: 'ready-made' | 'custom' | 'service';
  images: string[];
  colors: string[];
  sizeRange?: string[];
  tags: string[];
  rating: number;
  reviewCount: number;
  inStock: boolean;
  featured: boolean;
  deliveryDays: number;
}

export interface CartItem {
  productId: string;
  vendorId: string;
  title: string;
  price: number;
  currency: string;
  quantity: number;
  image?: string | null;
}
