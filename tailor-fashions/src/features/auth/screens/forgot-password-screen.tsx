import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { resetPassword } from '@/src/services/auth.service';
import { AuthShell } from '@/src/features/auth/components/auth-shell';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
});

export function ForgotPasswordScreen() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const { control, handleSubmit, formState: { errors, isValid } } = useForm<{ email: string }>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
    mode: 'onChange',
  });

  const submit = handleSubmit(async ({ email }) => {
    try {
      setBusy(true);
      await resetPassword(email.trim());
      Alert.alert('Password reset sent', 'Check your inbox for a secure reset link.');
      router.back();
    } catch (error) {
      Alert.alert('Reset failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  });

  return (
    <AuthShell
      variant="signup"
      title="Reset access with discretion."
      subtitle="We'll send a secure password reset link to your email address.">
      <Card style={{ backgroundColor: '#FFFFFF', borderColor: '#E7DDCB', padding: 18 }}>
        <View className="gap-4">
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, value } }) => (
              <Input
                label="Email address"
                keyboardType="email-address"
                autoCapitalize="none"
                value={value}
                onChangeText={onChange}
                error={errors.email?.message}
              />
            )}
          />
          <Button label="Send reset link" loading={busy} onPress={submit} disabled={!isValid || busy} />
          <Text className="text-xs text-[#6B7280]">
            If you used phone login, return to the OTP flow from the sign-in screen.
          </Text>
        </View>
      </Card>
    </AuthShell>
  );
}
