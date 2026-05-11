import type { AppUserProfile } from '@/src/types/domain';

export function getPostAuthRoute(profile: AppUserProfile | null | undefined) {
  if (!profile) {
    return '/login';
  }

  if (profile.role === 'admin') {
    return '/home';
  }

  if (!profile.profileComplete) {
    return profile.role === 'vendor' ? '/vendor' : '/customer';
  }

  return '/home';
}
