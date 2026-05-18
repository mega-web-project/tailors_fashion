import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';

import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { PasswordStrength } from '@/src/components/ui/password-strength';
import { ToggleChip } from '@/src/components/ui/toggle-chip';
import { signUpSchema } from '@/src/validation/auth';
import { registerWithEmail } from '@/src/services/auth.service';
import { upsertUserProfile } from '@/src/services/firestore.service';
import { useAuthStore } from '@/src/stores/auth-store';
import { AuthShell } from '@/src/features/auth/components/auth-shell';

const genderOptions = ['Female', 'Male', 'Non-binary', 'Prefer not to say'];

type SignUpForm = {
  fullName: string;
  username: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
  country: string;
  gender: string;
  role: 'customer' | 'vendor';
  vendorRole?: 'tailor' | 'fashion_designer' | 'dressmaker' | 'seamstress' | 'hair_stylist';
};

const vendorRoleOptions = [
  { value: 'tailor', label: 'Tailor' },
  { value: 'fashion_designer', label: 'Fashion designer' },
  { value: 'dressmaker', label: 'Dress maker' },
  { value: 'seamstress', label: 'Seamstress' },
  { value: 'hair_stylist', label: 'Hair stylist' },
] as const;

export function SignUpScreen() {
  const router = useRouter();
  const setRememberMe = useAuthStore((state) => state.setRememberMe);
  const [busy, setBusy] = useState(false);
  const [genderPickerVisible, setGenderPickerVisible] = useState(false);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isValid },
  } = useForm<SignUpForm>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      fullName: '',
      username: '',
      email: '',
      phoneNumber: '',
      password: '',
      confirmPassword: '',
      country: '',
      gender: '',
      role: 'customer',
      vendorRole: undefined,
    },
    mode: 'onChange',
  });

  const passwordValue = watch('password');
  const role = watch('role');

  const submit = handleSubmit(async (values) => {
    try {
      setBusy(true);
      const credential = await registerWithEmail({
        fullName: values.fullName.trim(),
        username: values.username.trim(),
        email: values.email.trim(),
        phoneNumber: values.phoneNumber.trim(),
        password: values.password,
        country: values.country.trim(),
        gender: values.gender.trim(),
        role: values.role,
        vendorRole: values.vendorRole,
      });

      await upsertUserProfile({
        uid: credential.user.uid,
        fullName: values.fullName.trim(),
        username: values.username.trim(),
        email: values.email.trim(),
        phoneNumber: values.phoneNumber.trim(),
        role: values.role,
        ...(values.vendorRole ? { vendorRole: values.vendorRole } : {}),
        country: values.country.trim(),
        gender: values.gender.trim(),
        onboardingStatus: values.role === 'customer' ? 'customer_profile' : 'vendor_business',
        profileComplete: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        rememberMe: true,
        biometricEnabled: false,
      });

      setRememberMe(true);
      router.replace(values.role === 'customer' ? '/home' : '/tailor-home');
    } catch (error) {
      Alert.alert('Sign up failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  });

  return (
    <AuthShell
      variant="signup"
      title="Join the atelier where taste meets technology."
      subtitle="Create your profile once, save your measurements securely, and unlock a curated fashion marketplace tailored to your style.">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
          <Card style={{ backgroundColor: '#FFFFFF', borderColor: '#E7DDCB', padding: 18 }}>
            <View className="gap-4">
              <Controller
                control={control}
                name="fullName"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Full name"
                    value={value}
                    onChangeText={onChange}
                    error={errors.fullName?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="username"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Username"
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                    error={errors.username?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                    error={errors.email?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="phoneNumber"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Phone number"
                    keyboardType="phone-pad"
                    value={value}
                    onChangeText={onChange}
                    error={errors.phoneNumber?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, value } }) => (
                  <View className="gap-2">
                    <Input
                      label="Password"
                      secureTextEntry
                      value={value}
                      onChangeText={onChange}
                      error={errors.password?.message}
                    />
                    <PasswordStrength password={passwordValue ?? ''} />
                  </View>
                )}
              />
              <Controller
                control={control}
                name="confirmPassword"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Confirm password"
                    secureTextEntry
                    value={value}
                    onChangeText={onChange}
                    error={errors.confirmPassword?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="country"
                render={({ field: { onChange, value } }) => (
                  <Input label="Country" value={value} onChangeText={onChange} error={errors.country?.message} />
                )}
              />
              <Controller
                control={control}
                name="gender"
                render={({ field: { onChange, value } }) => (
                  <View style={styles.dropdownField}>
                    <Text style={styles.dropdownLabel}>Gender</Text>
                    <Pressable onPress={() => setGenderPickerVisible(true)} style={styles.dropdownButton}>
                      <Text style={[styles.dropdownValue, !value && styles.dropdownPlaceholder]}>
                        {value || 'Select gender'}
                      </Text>
                    </Pressable>
                    {errors.gender?.message ? <Text style={styles.errorText}>{errors.gender.message}</Text> : null}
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
                                  onChange(option);
                                  setGenderPickerVisible(false);
                                }}
                                style={[
                                  styles.modalOption,
                                  value === option && styles.modalOptionActive,
                                ]}>
                                <Text style={styles.modalOptionText}>{option}</Text>
                              </Pressable>
                            ))}
                          </View>
                        </View>
                      </View>
                    </Modal>
                  </View>
                )}
              />

              <View className="gap-2">
                <Text className="text-sm font-medium tracking-[0.12em] text-[#6B4F3B]">Role selection</Text>
                <View className="flex-row gap-2">
                  <Controller
                    control={control}
                    name="role"
                    render={({ field: { value, onChange } }) => (
                      <>
                        <ToggleChip label="Customer" selected={value === 'customer'} onPress={() => onChange('customer')} />
                        <ToggleChip label="Vendor" selected={value === 'vendor'} onPress={() => onChange('vendor')} />
                      </>
                    )}
                  />
                </View>
              </View>

              {role === 'vendor' ? (
                <View className="gap-2">
                  <Text className="text-sm font-medium tracking-[0.12em] text-[#6B4F3B]">
                    Vendor specialization
                  </Text>
                  <Controller
                    control={control}
                    name="vendorRole"
                    render={({ field: { value, onChange } }) => (
                      <View className="flex-row flex-wrap gap-2">
                        {vendorRoleOptions.map((option) => (
                          <ToggleChip
                            key={option.value}
                            label={option.label}
                            selected={value === option.value}
                            onPress={() => onChange(option.value as SignUpForm['vendorRole'])}
                          />
                        ))}
                      </View>
                    )}
                  />
                </View>
              ) : null}

              <Button label="Create account" loading={busy} onPress={submit} disabled={!isValid || busy} />
              <Text className="text-xs leading-5 text-[#6B7280]">
                By continuing, you agree to secure account creation, biometric protection, and role-based
                onboarding. OTP verification is triggered after signup when required.
              </Text>
            </View>
          </Card>

          <View className="mt-5 flex-row items-center justify-center gap-2">
            <Text className="text-sm text-[#6B7280]">Already have an account?</Text>
            <Button label="Sign in" variant="ghost" onPress={() => router.replace('/login')} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthShell>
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
  errorText: {
    fontSize: 12,
    color: '#C23D3D',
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
});
