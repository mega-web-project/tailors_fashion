import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { otpSchema } from '@/src/validation/auth';
import { exchangeCustomPhoneToken } from '@/src/services/auth.service';
import { AuthShell } from '@/src/features/auth/components/auth-shell';

export function VerifyOtpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ verificationId?: string; phone?: string; mode?: string }>();
  const [busy, setBusy] = useState(false);
  const { control, handleSubmit, formState: { errors, isValid } } = useForm<{ otp: string }>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' },
    mode: 'onChange',
  });

  const submit = handleSubmit(async ({ otp }) => {
    try {
      setBusy(true);
      if (!params.verificationId) {
        throw new Error('Missing verification session.');
      }
      await exchangeCustomPhoneToken(params.verificationId, otp.trim());
      router.replace('/home');
    } catch (error) {
      Alert.alert('Verification failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  });

  return (
    <AuthShell
      variant="signup"
      title="Verify your secure session."
      subtitle={`Enter the OTP sent to ${params.phone ?? 'your device'} to complete sign-in.`}>
      <Card style={{ backgroundColor: '#FFFFFF', borderColor: '#E7DDCB', padding: 18 }}>
        <View className="gap-4">
          <Controller
            control={control}
            name="otp"
            render={({ field: { onChange, value } }) => (
              <Input
                label="OTP code"
                keyboardType="numeric"
                value={value}
                onChangeText={onChange}
                error={errors.otp?.message}
              />
            )}
          />
          <Button label="Verify code" loading={busy} onPress={submit} disabled={!isValid || busy} />
          <Text className="text-xs text-[#6B7280]">
            For production, pair this screen with a Firebase Function that validates SMS codes and returns a custom token.
          </Text>
        </View>
      </Card>
    </AuthShell>
  );
}
