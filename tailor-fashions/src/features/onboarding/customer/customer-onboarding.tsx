import { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';

import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { SectionHeader } from '@/src/components/ui/section-header';
import { Stepper } from '@/src/components/ui/stepper';
import { ToggleChip } from '@/src/components/ui/toggle-chip';
import { pickImageFromLibrary } from '@/src/lib/image-picker';
import { getOnboardingResumeStep } from '@/src/lib/onboarding';
import { useAuthStore } from '@/src/stores/auth-store';
import { saveMeasurementProfile, upsertUserProfile } from '@/src/services/firestore.service';

const styleOptions = ['Elegant', 'Classic', 'Modern', 'Traditional', 'Streetwear', 'Evening'];
const colorOptions = ['Black', 'Gold', 'Cream', 'Emerald', 'Burgundy', 'Navy'];
const eventOptions = ['Wedding', 'Office', 'Party', 'Casual', 'Bridal', 'Festive'];
const preferenceOptions = ['Traditional', 'Modern', 'Both'];

export function CustomerOnboarding() {
  const router = useRouter();
  const params = useLocalSearchParams<{ step?: string }>();
  const profile = useAuthStore((state) => state.profile);
  const patchProfile = useAuthStore((state) => state.patchProfile);
  const customerDraft = profile?.onboardingDraft?.customer;
  const initialStep = useMemo(() => {
    const routeStep = Array.isArray(params.step) ? params.step[0] : params.step;
    const parsedStep = Number(routeStep);
    if (!Number.isNaN(parsedStep)) {
      return Math.max(0, Math.min(4, parsedStep));
    }
    return getOnboardingResumeStep(profile);
  }, [params.step, profile]);
  const [step, setStep] = useState(initialStep);
  useEffect(() => {
    setStep(initialStep);
  }, [initialStep]);
  const [busy, setBusy] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(customerDraft?.photoURL ?? profile?.photoURL ?? null);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [genderPickerVisible, setGenderPickerVisible] = useState(false);
  const [styleSelections, setStyleSelections] = useState<string[]>(customerDraft?.styleSelections ?? []);
  const [colorSelections, setColorSelections] = useState<string[]>(customerDraft?.colorSelections ?? []);
  const [eventSelections, setEventSelections] = useState<string[]>(customerDraft?.eventSelections ?? []);
  const [preferenceSelections, setPreferenceSelections] = useState<string[]>(
    customerDraft?.preferenceSelections ?? [],
  );

  const [measurements, setMeasurements] = useState(
    customerDraft?.measurements ?? {
      chest: '',
      waist: '',
      hip: '',
      shoulder: '',
      sleeve: '',
      height: '',
      weight: '',
      bust: '',
      neck: '',
      inseam: '',
      dressLength: '',
    },
  );

  const [profileForm, setProfileForm] = useState({
    fullName: customerDraft?.profileForm?.fullName ?? profile?.fullName ?? '',
    gender: customerDraft?.profileForm?.gender ?? profile?.gender ?? '',
    dateOfBirth: customerDraft?.profileForm?.dateOfBirth ?? '',
    country: customerDraft?.profileForm?.country ?? profile?.country ?? '',
    city: customerDraft?.profileForm?.city ?? '',
    language: customerDraft?.profileForm?.language ?? '',
  });
  const [addressForm, setAddressForm] = useState({
    street: customerDraft?.addressForm?.street ?? '',
    city: customerDraft?.addressForm?.city ?? '',
    region: customerDraft?.addressForm?.region ?? '',
    instructions: customerDraft?.addressForm?.instructions ?? '',
  });

  const totalSteps = 5;
  const uid = profile?.uid;

  const canContinue = useMemo(() => {
    if (step === 0) return Boolean(profileForm.fullName && profileForm.gender && profileForm.country);
    if (step === 1) return styleSelections.length > 0 && colorSelections.length > 0;
    if (step === 2) return Boolean(measurements.chest && measurements.waist && measurements.height);
    if (step === 3) return Boolean(addressForm.street && addressForm.city);
    return true;
  }, [addressForm.city, addressForm.street, colorSelections.length, measurements.chest, measurements.height, measurements.waist, profileForm.country, profileForm.fullName, profileForm.gender, step, styleSelections.length]);

  const toggleItem = (item: string, list: string[], setter: (items: string[]) => void) => {
    setter(list.includes(item) ? list.filter((value) => value !== item) : [...list, item]);
  };

  const genderOptions = ['Female', 'Male', 'Non-binary', 'Prefer not to say'];

  const formatDate = (date: Date) => {
    return date.toISOString().split('T')[0];
  };

  const parseDate = (value: string) => {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? new Date(2000, 0, 1) : parsed;
  };

  const pickProfilePhoto = async () => {
    const uri = await pickImageFromLibrary({ allowsEditing: true, aspect: [1, 1], quality: 0.85 });
    if (!uri) {
      return;
    }

    setPhotoUrl(uri);
    patchProfile({ photoURL: uri });
  };

  const buildCustomerDraft = () => ({
    customer: {
      profileForm: { ...profileForm },
      styleSelections: [...styleSelections],
      colorSelections: [...colorSelections],
      eventSelections: [...eventSelections],
      preferenceSelections: [...preferenceSelections],
      measurements: { ...measurements },
      addressForm: { ...addressForm },
      photoURL: photoUrl,
    },
  });

  const persistCurrentStep = async () => {
    if (!profile || !uid) return;
    const onboardingDraft = {
      ...(profile.onboardingDraft ?? {}),
      ...buildCustomerDraft(),
    };

    if (step === 0) {
      await upsertUserProfile({
        ...profile,
        fullName: profileForm.fullName,
        gender: profileForm.gender,
        country: profileForm.country,
        photoURL: photoUrl,
        onboardingDraft,
        onboardingStatus: 'customer_profile',
        updatedAt: new Date().toISOString(),
      });
    }

    if (step === 1) {
      await upsertUserProfile({
        ...profile,
        onboardingDraft,
        onboardingStatus: 'customer_styles',
        updatedAt: new Date().toISOString(),
      });
    }

    if (step === 2) {
      await saveMeasurementProfile(uid, {
        id: 'primary',
        label: 'Primary body profile',
        chest: Number(measurements.chest),
        waist: Number(measurements.waist),
        hip: Number(measurements.hip),
        shoulder: Number(measurements.shoulder),
        sleeve: Number(measurements.sleeve),
        height: Number(measurements.height),
        weight: Number(measurements.weight),
        bust: Number(measurements.bust),
        neck: Number(measurements.neck),
        inseam: Number(measurements.inseam),
        dressLength: Number(measurements.dressLength),
        privacyMode: 'private',
        updatedAt: new Date().toISOString(),
      });
      await upsertUserProfile({
        ...profile,
        onboardingDraft,
        onboardingStatus: 'customer_measurements',
        updatedAt: new Date().toISOString(),
      });
    }

    if (step === 3) {
      await upsertUserProfile({
        ...profile,
        onboardingDraft,
        onboardingStatus: 'customer_delivery',
        updatedAt: new Date().toISOString(),
      });
    }

    if (step === 4) {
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
      await persistCurrentStep();
      if (step < totalSteps - 1) {
        setStep((value) => value + 1);
      } else {
        router.replace('/home');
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
          eyebrow="Customer onboarding"
          title="Build your private style vault."
          description="Set up your profile, style preferences, measurements, and delivery details so the platform can recommend the perfect dresses and tailors."
        />

        <Stepper current={step + 1} total={totalSteps} label="Customer setup" />

        <Card style={{ backgroundColor: '#FFFFFF', borderColor: '#E7DDCB', padding: 18 }}>
          {step === 0 ? (
            <View className="gap-4">
              <Pressable
                onPress={pickProfilePhoto}
                className="h-36 items-center justify-center rounded-[24px] border border-dashed border-[#E7DDCB] bg-[#F0E8D6]">
                {photoUrl ? (
                  <Image source={{ uri: photoUrl }} className="h-28 w-28 rounded-full" />
                ) : (
                  <Text className="text-sm text-[#6B7280]">Tap to choose profile image</Text>
                )}
              </Pressable>
              <Input
                label="Name"
                value={profileForm.fullName}
                onChangeText={(value) => setProfileForm((prev) => ({ ...prev, fullName: value }))}
              />
              <View style={styles.dropdownField}>
                <Text style={styles.dropdownLabel}>Gender</Text>
                <Pressable onPress={() => setGenderPickerVisible(true)} style={styles.dropdownButton}>
                  <Text style={[styles.dropdownValue, !profileForm.gender && styles.dropdownPlaceholder]}>
                    {profileForm.gender || 'Select gender'}
                  </Text>
                </Pressable>
              </View>
              <Modal
                visible={genderPickerVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setGenderPickerVisible(false)}>
                <View style={styles.modalBackdrop}>
                  <Pressable style={styles.modalScrim} onPress={() => setGenderPickerVisible(false)} />
                  <View style={styles.modalCard}>
                    <Text style={styles.modalTitle}>Select gender</Text>
                    <View style={styles.modalList}>
                      {genderOptions.map((option) => (
                        <Pressable
                          key={option}
                          onPress={() => {
                            setProfileForm((prev) => ({ ...prev, gender: option }));
                            setGenderPickerVisible(false);
                          }}
                          style={[
                            styles.modalOption,
                            profileForm.gender === option && styles.modalOptionActive,
                          ]}>
                          <Text style={styles.modalOptionText}>{option}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                </View>
              </Modal>
              <View style={styles.datePickerWrap}>
                <Text style={styles.dateLabel}>Date of birth</Text>
                <Pressable onPress={() => setDatePickerVisible(true)} style={styles.dateButton}>
                  <Text style={[styles.dateButtonText, !profileForm.dateOfBirth && styles.datePlaceholder]}>
                    {profileForm.dateOfBirth || 'Select date'}
                  </Text>
                </Pressable>
                {datePickerVisible ? (
                  <DateTimePicker
                    value={parseDate(profileForm.dateOfBirth)}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    maximumDate={new Date()}
                    onChange={(_, selectedDate) => {
                      if (Platform.OS !== 'ios') {
                        setDatePickerVisible(false);
                      }
                      if (selectedDate) {
                        setProfileForm((prev) => ({ ...prev, dateOfBirth: formatDate(selectedDate) }));
                      }
                    }}
                  />
                ) : null}
                {Platform.OS === 'ios' && datePickerVisible ? (
                  <Pressable onPress={() => setDatePickerVisible(false)} style={styles.doneButton}>
                    <Text style={styles.doneButtonText}>Done</Text>
                  </Pressable>
                ) : null}
              </View>
              <Input
                label="Country"
                value={profileForm.country}
                onChangeText={(value) => setProfileForm((prev) => ({ ...prev, country: value }))}
              />
              <Input label="City" value={profileForm.city} onChangeText={(value) => setProfileForm((prev) => ({ ...prev, city: value }))} />
              <Input
                label="Language"
                value={profileForm.language}
                onChangeText={(value) => setProfileForm((prev) => ({ ...prev, language: value }))}
              />
            </View>
          ) : null}

          {step === 1 ? (
            <View className="gap-5">
              <View className="gap-3">
                <Text className="text-sm font-medium tracking-[0.12em] text-[#6B4F3B]">Fashion styles</Text>
                <View className="flex-row flex-wrap gap-2">
                  {styleOptions.map((item) => (
                    <ToggleChip
                      key={item}
                      label={item}
                      selected={styleSelections.includes(item)}
                      onPress={() => toggleItem(item, styleSelections, setStyleSelections)}
                    />
                  ))}
                </View>
              </View>
              <View className="gap-3">
                <Text className="text-sm font-medium tracking-[0.12em] text-[#6B4F3B]">Favorite colors</Text>
                <View className="flex-row flex-wrap gap-2">
                  {colorOptions.map((item) => (
                    <ToggleChip
                      key={item}
                      label={item}
                      selected={colorSelections.includes(item)}
                      onPress={() => toggleItem(item, colorSelections, setColorSelections)}
                    />
                  ))}
                </View>
              </View>
              <View className="gap-3">
                <Text className="text-sm font-medium tracking-[0.12em] text-[#6B4F3B]">Event categories</Text>
                <View className="flex-row flex-wrap gap-2">
                  {eventOptions.map((item) => (
                    <ToggleChip
                      key={item}
                      label={item}
                      selected={eventSelections.includes(item)}
                      onPress={() => toggleItem(item, eventSelections, setEventSelections)}
                    />
                  ))}
                </View>
              </View>
              <View className="gap-3">
                <Text className="text-sm font-medium tracking-[0.12em] text-[#6B4F3B]">Style identity</Text>
                <View className="flex-row flex-wrap gap-2">
                  {preferenceOptions.map((item) => (
                    <ToggleChip
                      key={item}
                      label={item}
                      selected={preferenceSelections.includes(item)}
                      onPress={() => toggleItem(item, preferenceSelections, setPreferenceSelections)}
                    />
                  ))}
                </View>
              </View>
            </View>
          ) : null}

          {step === 2 ? (
            <View className="gap-4">
              <SectionHeader
                eyebrow="Measurements"
                title="Save your exact fit profile."
                description="Measurements are private by default and can be duplicated into multiple body profiles."
              />
              {Object.keys(measurements).map((key) => (
                <Input
                  key={key}
                  label={key.replace(/([A-Z])/g, ' $1')}
                  keyboardType="numeric"
                  value={(measurements as Record<string, string>)[key]}
                  onChangeText={(value) => setMeasurements((prev) => ({ ...prev, [key]: value }))}
                />
              ))}
            </View>
          ) : null}

          {step === 3 ? (
            <View className="gap-4">
              <SectionHeader
                eyebrow="Delivery"
                title="Add your delivery location."
                description="Use GPS and multiple addresses so vendors can deliver or arrange pickup with minimal friction."
              />
              <Input
                label="Street address"
                value={addressForm.street}
                onChangeText={(value) => setAddressForm((prev) => ({ ...prev, street: value }))}
              />
              <Input
                label="City"
                value={addressForm.city}
                onChangeText={(value) => setAddressForm((prev) => ({ ...prev, city: value }))}
              />
              <Input
                label="State / Region"
                value={addressForm.region}
                onChangeText={(value) => setAddressForm((prev) => ({ ...prev, region: value }))}
              />
              <Input
                label="Delivery notes"
                value={addressForm.instructions}
                onChangeText={(value) => setAddressForm((prev) => ({ ...prev, instructions: value }))}
              />
            </View>
          ) : null}

          {step === 4 ? (
            <View className="gap-4">
              <SectionHeader
                eyebrow="Personalized experience"
                title="Your fashion feed is now being curated."
                description="The app can now suggest dresses, vendors, and lookbooks using your preferences and measurements."
              />
              <View className="rounded-2xl border border-[#E7DDCB] bg-[#F9F0DC] px-4 py-4">
                <Text className="text-sm text-[#6B7280]">
                  Recommended next actions include: browse curated products, save favorite vendors, and
                  preview custom outfit suggestions.
                </Text>
              </View>
            </View>
          ) : null}
        </Card>

        <View className="flex-row gap-3">
          <Button
            label="Back"
            variant="secondary"
            disabled={step === 0 || busy}
            onPress={() => setStep((value) => Math.max(0, value - 1))}
          />
          <Button
            label={step === totalSteps - 1 ? 'Complete setup' : 'Continue'}
            loading={busy}
            onPress={nextStep}
            disabled={!canContinue || busy}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  dropdownField: {
    gap: 8,
  },
  dropdownLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: '#6B4F3B',
  },
  dropdownButton: {
    minHeight: 54,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E7DDCB',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  dropdownValue: {
    fontSize: 16,
    color: '#111827',
  },
  dropdownPlaceholder: {
    color: '#9CA3AF',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(26,18,9,0.35)',
  },
  modalScrim: {
    ...StyleSheet.absoluteFillObject,
  },
  modalCard: {
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7DDCB',
    padding: 18,
    gap: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  modalList: {
    gap: 10,
  },
  modalOption: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E7DDCB',
    backgroundColor: '#FBF7EF',
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  modalOptionActive: {
    borderColor: '#C9973A',
    backgroundColor: '#F9F0DC',
  },
  modalOptionText: {
    fontSize: 15,
    color: '#111827',
  },
  datePickerWrap: {
    gap: 8,
  },
  dateLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: '#6B4F3B',
  },
  dateButton: {
    minHeight: 54,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E7DDCB',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  dateButtonText: {
    fontSize: 16,
    color: '#111827',
  },
  datePlaceholder: {
    color: '#9CA3AF',
  },
  doneButton: {
    alignSelf: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  doneButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#C9973A',
  },
});
