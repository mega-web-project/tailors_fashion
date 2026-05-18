import { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { SectionHeader } from '@/src/components/ui/section-header';
import { Stepper } from '@/src/components/ui/stepper';
import { ToggleChip } from '@/src/components/ui/toggle-chip';
import { pickImageFromLibrary } from '@/src/lib/image-picker';
import { getOnboardingResumeStep } from '@/src/lib/onboarding';
import { useAuthStore } from '@/src/stores/auth-store';
import { upsertUserProfile } from '@/src/services/firestore.service';

const serviceOptions = ['Custom tailoring', 'Ready-made dresses', 'Home service', 'Bridal', 'Express tailoring'];
const paymentOptions = ['Mobile Money', 'Bank account', 'Stripe', 'Paystack'];
const dayOptions = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function VendorOnboarding() {
  const router = useRouter();
  const params = useLocalSearchParams<{ step?: string }>();
  const profile = useAuthStore((state) => state.profile);
  const patchProfile = useAuthStore((state) => state.patchProfile);
  const vendorDraft = profile?.onboardingDraft?.vendor;
  const initialStep = useMemo(() => {
    const routeStep = Array.isArray(params.step) ? params.step[0] : params.step;
    const parsedStep = Number(routeStep);
    if (!Number.isNaN(parsedStep)) {
      return Math.max(0, Math.min(6, parsedStep));
    }
    return getOnboardingResumeStep(profile);
  }, [params.step, profile]);
  const [step, setStep] = useState(initialStep);
  useEffect(() => {
    setStep(initialStep);
  }, [initialStep]);
  const [busy, setBusy] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(vendorDraft?.logoUrl ?? null);
  const [bannerUrl, setBannerUrl] = useState<string | null>(vendorDraft?.bannerUrl ?? null);
  const [portfolio, setPortfolio] = useState<string[]>(vendorDraft?.portfolio ?? []);
  const [workingDays, setWorkingDays] = useState<string[]>(vendorDraft?.workingDays ?? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [services, setServices] = useState<string[]>(vendorDraft?.services ?? []);
  const [payments, setPayments] = useState<string[]>(vendorDraft?.payments ?? []);

  const [form, setForm] = useState({
    businessName: '',
    bio: '',
    experience: '',
    category: '',
    genderSpecialization: '',
    location: '',
    startingPrice: '',
    deliveryDuration: '',
    rushFee: '',
    coverageArea: '',
    pickupOptions: '',
    storeDescription: '',
    socialLinks: '',
  });

  const [kycUris, setKycUris] = useState<string[]>(vendorDraft?.kycUris ?? []);
  const totalSteps = 7;

  const canContinue = useMemo(() => {
    if (step === 0) return Boolean(form.businessName && form.bio && form.category && form.location);
    if (step === 1) return portfolio.length > 0 || Boolean(logoUrl);
    if (step === 2) return services.length > 0 && Boolean(form.startingPrice);
    if (step === 3) return workingDays.length > 0 && Boolean(form.coverageArea);
    if (step === 4) return payments.length > 0 && kycUris.length > 0;
    if (step === 5) return Boolean(form.storeDescription);
    return true;
  }, [form.bio, form.businessName, form.category, form.coverageArea, form.location, form.startingPrice, form.storeDescription, kycUris.length, logoUrl, payments.length, portfolio.length, services.length, step, workingDays.length]);

  const toggleItem = (item: string, list: string[], setter: (items: string[]) => void) => {
    setter(list.includes(item) ? list.filter((value) => value !== item) : [...list, item]);
  };

  const pickLogo = async () => {
    const uri = await pickImageFromLibrary({ allowsEditing: true, aspect: [1, 1], quality: 0.85 });
    if (!uri) return;

    setLogoUrl(uri);
    patchProfile({ photoURL: uri });
  };

  const pickBanner = async () => {
    const uri = await pickImageFromLibrary({ allowsEditing: true, aspect: [16, 9], quality: 0.85 });
    if (!uri) return;

    setBannerUrl(uri);
  };

  const addPortfolioItem = async () => {
    const uri = await pickImageFromLibrary({ allowsEditing: false, quality: 0.85 });
    if (!uri) return;

    setPortfolio((prev) => [...prev, uri]);
  };

  const addKycDocument = async () => {
    const uri = await pickImageFromLibrary({ allowsEditing: false, quality: 0.8 });
    if (!uri) return;

    setKycUris((prev) => [...prev, uri]);
  };

  const buildVendorDraft = () => ({
    vendor: {
      form: { ...form },
      logoUrl,
      bannerUrl,
      portfolio: [...portfolio],
      workingDays: [...workingDays],
      services: [...services],
      payments: [...payments],
      kycUris: [...kycUris],
    },
  });

  const persistStep = async () => {
    if (!profile) return;
    const onboardingDraft = {
      ...(profile.onboardingDraft ?? {}),
      ...buildVendorDraft(),
    };

    if (step === 0) {
      await upsertUserProfile({
        ...profile,
        fullName: form.businessName,
        onboardingDraft,
        onboardingStatus: 'vendor_business',
        updatedAt: new Date().toISOString(),
      });
    }

    if (step === 1) {
      await upsertUserProfile({
        ...profile,
        onboardingDraft,
        onboardingStatus: 'vendor_portfolio',
        updatedAt: new Date().toISOString(),
      });
    }

    if (step === 2) {
      await upsertUserProfile({
        ...profile,
        onboardingDraft,
        onboardingStatus: 'vendor_services',
        updatedAt: new Date().toISOString(),
      });
    }

    if (step === 3) {
      await upsertUserProfile({
        ...profile,
        onboardingDraft,
        onboardingStatus: 'vendor_availability',
        updatedAt: new Date().toISOString(),
      });
    }

    if (step === 4) {
      await upsertUserProfile({
        ...profile,
        onboardingDraft,
        onboardingStatus: 'vendor_payment',
        updatedAt: new Date().toISOString(),
      });
    }

    if (step === 5) {
      await upsertUserProfile({
        ...profile,
        onboardingDraft,
        onboardingStatus: 'vendor_store',
        updatedAt: new Date().toISOString(),
      });
    }

    if (step === 6) {
      await upsertUserProfile({
        ...profile,
        onboardingDraft,
        onboardingStatus: 'complete',
        profileComplete: true,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const nextStep = async () => {
    try {
      setBusy(true);
      await persistStep();
      if (step < totalSteps - 1) {
        setStep((value) => value + 1);
      } else {
        router.replace('/tailor-home');
      }
    } catch (error) {
      Alert.alert('Could not save', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-[#FBF7EF]" contentContainerStyle={{ padding: 20, paddingBottom: 36 }}>
      <View className="gap-6">
        <SectionHeader
          eyebrow="Vendor onboarding"
          title="Build a couture storefront that converts."
          description="Set up your business profile, premium portfolio, services, availability, payments, and branded shop experience."
        />
        <Stepper current={step + 1} total={totalSteps} label="Vendor setup" />

        <Card style={{ backgroundColor: '#FFFFFF', borderColor: '#E7DDCB', padding: 18 }}>
          {step === 0 ? (
            <View className="gap-4">
              <Input label="Business name" value={form.businessName} onChangeText={(value) => setForm((prev) => ({ ...prev, businessName: value }))} />
              <Input label="Bio" value={form.bio} onChangeText={(value) => setForm((prev) => ({ ...prev, bio: value }))} />
              <Input label="Experience" value={form.experience} onChangeText={(value) => setForm((prev) => ({ ...prev, experience: value }))} />
              <Input label="Fashion category" value={form.category} onChangeText={(value) => setForm((prev) => ({ ...prev, category: value }))} />
              <Input
                label="Gender specialization"
                value={form.genderSpecialization}
                onChangeText={(value) => setForm((prev) => ({ ...prev, genderSpecialization: value }))}
              />
              <Input label="Location" value={form.location} onChangeText={(value) => setForm((prev) => ({ ...prev, location: value }))} />
              <Pressable
                onPress={pickLogo}
                className="h-32 items-center justify-center rounded-[24px] border border-dashed border-[#E7DDCB] bg-[#F0E8D6]">
                {logoUrl ? <Image source={{ uri: logoUrl }} className="h-20 w-20 rounded-full" /> : <Text className="text-sm text-[#6B7280]">Tap to choose brand logo</Text>}
              </Pressable>
              <Pressable
                onPress={pickBanner}
                className="h-36 items-center justify-center rounded-[24px] border border-dashed border-[#E7DDCB] bg-[#F0E8D6]">
                {bannerUrl ? <Image source={{ uri: bannerUrl }} className="h-28 w-full rounded-[20px]" /> : <Text className="text-sm text-[#6B7280]">Tap to choose shop banner</Text>}
              </Pressable>
            </View>
          ) : null}

          {step === 1 ? (
            <View className="gap-4">
              <SectionHeader eyebrow="Portfolio" title="Show signature work." description="Upload polished images and videos to build trust instantly." />
              <Button
                label="Add portfolio image"
                variant="secondary"
                onPress={addPortfolioItem}
              />
              <View className="rounded-2xl border border-[#E7DDCB] bg-[#F9F0DC] px-4 py-4">
                <Text className="text-sm text-[#6B7280]">
                  {portfolio.length > 0 ? `${portfolio.length} portfolio items uploaded.` : 'No portfolio items yet.'}
                </Text>
              </View>
            </View>
          ) : null}

          {step === 2 ? (
            <View className="gap-4">
              <SectionHeader eyebrow="Services" title="Define your offer" description="Choose the services and pricing model that reflect your brand." />
              <View className="flex-row flex-wrap gap-2">
                {serviceOptions.map((item) => (
                  <ToggleChip key={item} label={item} selected={services.includes(item)} onPress={() => toggleItem(item, services, setServices)} />
                ))}
              </View>
              <Input label="Starting price" keyboardType="numeric" value={form.startingPrice} onChangeText={(value) => setForm((prev) => ({ ...prev, startingPrice: value }))} />
              <Input label="Delivery duration" value={form.deliveryDuration} onChangeText={(value) => setForm((prev) => ({ ...prev, deliveryDuration: value }))} />
              <Input label="Rush fee" keyboardType="numeric" value={form.rushFee} onChangeText={(value) => setForm((prev) => ({ ...prev, rushFee: value }))} />
            </View>
          ) : null}

          {step === 3 ? (
            <View className="gap-4">
              <SectionHeader eyebrow="Availability" title="Protect your time" description="Set working days, coverage area, and pickup options." />
              <View className="flex-row flex-wrap gap-2">
                {dayOptions.map((day) => (
                  <ToggleChip key={day} label={day} selected={workingDays.includes(day)} onPress={() => toggleItem(day, workingDays, setWorkingDays)} />
                ))}
              </View>
              <Input label="Delivery coverage" value={form.coverageArea} onChangeText={(value) => setForm((prev) => ({ ...prev, coverageArea: value }))} />
              <Input label="Pickup options" value={form.pickupOptions} onChangeText={(value) => setForm((prev) => ({ ...prev, pickupOptions: value }))} />
            </View>
          ) : null}

          {step === 4 ? (
            <View className="gap-4">
              <SectionHeader eyebrow="Payments" title="Connect payout rails" description="Collect bank, mobile money, Stripe, or Paystack details securely and upload KYC docs." />
              <View className="flex-row flex-wrap gap-2">
                {paymentOptions.map((item) => (
                  <ToggleChip key={item} label={item} selected={payments.includes(item)} onPress={() => toggleItem(item, payments, setPayments)} />
                ))}
              </View>
              <Button
                label="Add KYC photo"
                variant="secondary"
                onPress={addKycDocument}
              />
              <View className="rounded-2xl border border-[#E7DDCB] bg-[#F9F0DC] px-4 py-4">
                <Text className="text-sm text-[#6B7280]">
                  {kycUris.length > 0 ? `${kycUris.length} secure documents uploaded.` : 'No KYC documents uploaded yet.'}
                </Text>
              </View>
            </View>
          ) : null}

          {step === 5 ? (
            <View className="gap-4">
              <SectionHeader eyebrow="Store design" title="Shape the boutique" description="Add your store description, social links, and branding cues." />
              <Input label="Store description" value={form.storeDescription} onChangeText={(value) => setForm((prev) => ({ ...prev, storeDescription: value }))} />
              <Input label="Social links" value={form.socialLinks} onChangeText={(value) => setForm((prev) => ({ ...prev, socialLinks: value }))} />
            </View>
          ) : null}

          {step === 6 ? (
            <View className="gap-4">
              <SectionHeader eyebrow="Complete" title="Vendor dashboard preview" description="Your shop is ready for the first listing, analytics, and order management." />
              <View className="rounded-[24px] border border-[#E7DDCB] bg-[#F0E8D6] px-4 py-4">
                <Text className="text-sm text-[#6B7280]">
                  Welcome tutorial, first listing setup, commission overview, appointment calendar, and payout dashboard are ready next.
                </Text>
              </View>
            </View>
          ) : null}
        </Card>

        <View className="flex-row gap-3">
          <Button label="Back" variant="secondary" disabled={step === 0 || busy} onPress={() => setStep((value) => Math.max(0, value - 1))} />
          <Button label={step === totalSteps - 1 ? 'Complete setup' : 'Continue'} loading={busy} onPress={nextStep} disabled={!canContinue || busy} />
        </View>
      </View>
    </ScrollView>
  );
}
