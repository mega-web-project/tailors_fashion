import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as LocalAuthentication from 'expo-local-authentication';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { Feather, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { usePathname, useRouter } from 'expo-router';

import ColorsTheme from '@/src/theme/colors';
import TypographyTheme from '@/src/theme/typography';
import SpacingTheme from '@/src/theme/spacing';
import { getPostAuthRoute } from '@/src/lib/auth-routing';
import { env } from '@/src/config/env';
import { getFirebaseAuth } from '@/src/lib/firebase';
import { useAuthStore } from '@/src/stores/auth-store';
import {
  authenticateWithGoogle,
  authenticateBiometrically,
  isBiometricAvailable,
  persistLoginCredentials,
  persistAuthPreference,
  readLoginCredentials,
  signInWithEmail,
} from '@/src/services/auth.service';

WebBrowser.maybeCompleteAuthSession();

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required').min(6, 'At least 6 characters'),
});

const defaultValues = {
  email: '',
  password: '',
};

function normalizeAuthProvider(providerId) {
  if (providerId === 'google.com') {
    return 'google';
  }
  if (providerId === 'apple.com') {
    return 'apple';
  }
  if (providerId === 'facebook.com') {
    return 'facebook';
  }
  if (providerId === 'phone') {
    return 'phone';
  }
  return 'password';
}

function LoginScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const status = useAuthStore((state) => state.status);
  const setRememberMe = useAuthStore((state) => state.setRememberMe);
  const setBiometricEnabled = useAuthStore((state) => state.setBiometricEnabled);
  const profile = useAuthStore((state) => state.profile);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [fpState, setFpState] = useState('idle');
  const [formError, setFormError] = useState('');

  const fpScaleAnim = useRef(new Animated.Value(1)).current;
  const fpOpacityAnim = useRef(new Animated.Value(1)).current;
  const fpLoopRef = useRef(null);
  const fpFlashRef = useRef(null);
  const lastRedirect = useRef(null);

  const [, , googlePromptAsync] = Google.useIdTokenAuthRequest(
    {
      androidClientId: env.googleAndroidClientId || undefined,
      webClientId: env.googleWebClientId || undefined,
      selectAccount: true,
    },
    {
      native: 'tailorfashions://oauthredirect',
    },
  );

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues,
    mode: 'onSubmit',
  });

  const stopFingerprintAnimations = useCallback(() => {
    if (fpLoopRef.current && typeof fpLoopRef.current.stop === 'function') {
      fpLoopRef.current.stop();
    }
    if (fpFlashRef.current && typeof fpFlashRef.current.stop === 'function') {
      fpFlashRef.current.stop();
    }

    fpLoopRef.current = null;
    fpFlashRef.current = null;
    fpScaleAnim.stopAnimation();
    fpOpacityAnim.stopAnimation();
    fpScaleAnim.setValue(1);
    fpOpacityAnim.setValue(1);
  }, [fpOpacityAnim, fpScaleAnim]);

  useEffect(() => {
    return () => {
      stopFingerprintAnimations();
    };
  }, [stopFingerprintAnimations]);

  useEffect(() => {
    if (status !== 'authenticated' || !profile) {
      return;
    }

    const nextPath = getPostAuthRoute(profile);

    if (!nextPath || pathname === nextPath || lastRedirect.current === nextPath) {
      return;
    }

    lastRedirect.current = nextPath;
    router.replace(nextPath);
  }, [pathname, profile, router, status]);

  const startFingerprintAnimations = useCallback(() => {
    stopFingerprintAnimations();

    fpScaleAnim.setValue(1);
    fpOpacityAnim.setValue(0.6);

    const loop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(fpScaleAnim, {
            toValue: 1.12,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(fpOpacityAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(fpScaleAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(fpOpacityAnim, {
            toValue: 0.6,
            duration: 600,
            useNativeDriver: true,
          }),
        ]),
      ]),
    );

    fpLoopRef.current = loop;
    loop.start();
  }, [fpOpacityAnim, fpScaleAnim, stopFingerprintAnimations]);

  const runFingerprintErrorFlash = useCallback(() => {
    stopFingerprintAnimations();
    fpOpacityAnim.setValue(1);

    const flash = Animated.sequence([
      Animated.timing(fpOpacityAnim, {
        toValue: 0.3,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.timing(fpOpacityAnim, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.timing(fpOpacityAnim, {
        toValue: 0.3,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.timing(fpOpacityAnim, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
    ]);

    fpFlashRef.current = flash;
    flash.start(({ finished }) => {
      if (finished) {
        setFpState('idle');
      }
    });
  }, [fpOpacityAnim, stopFingerprintAnimations]);

  const completeSuccessfulLogin = useCallback(
    async (provider) => {
      setRememberMe(true);
      const biometricAvailable = await isBiometricAvailable();
      setBiometricEnabled(biometricAvailable);
      await persistAuthPreference(provider, true);
    },
    [setBiometricEnabled, setRememberMe],
  );

  const onFingerprintPress = useCallback(async () => {
    if (fpState === 'scanning') {
      return;
    }

    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();

      if (!compatible || !enrolled) {
        setFormError('Biometric login is not set up on this device.');
        return;
      }

      setFormError('');
      setFpState('scanning');
      startFingerprintAnimations();

      const result = await authenticateBiometrically();

      stopFingerprintAnimations();

      if (!result.success) {
        setFpState('error');
        runFingerprintErrorFlash();
        return;
      }

      const auth = getFirebaseAuth();
      if (auth) {
        await auth.authStateReady();
        if (auth.currentUser) {
          setFpState('success');
          await completeSuccessfulLogin(
            normalizeAuthProvider(auth.currentUser.providerData[0]?.providerId),
          );
          return;
        }
      }

      const savedCredentials = await readLoginCredentials();
      if (savedCredentials) {
        await signInWithEmail(savedCredentials.email, savedCredentials.password);
        setFpState('success');
        await completeSuccessfulLogin('password');
        return;
      }

      setFpState('error');
      setFormError('No saved credentials were found. Sign in with email first.');
      runFingerprintErrorFlash();
    } catch (error) {
      console.error(error);
      stopFingerprintAnimations();
      setFpState('error');
      setFormError(error instanceof Error ? error.message : 'Fingerprint sign-in failed.');
      runFingerprintErrorFlash();
    }
  }, [completeSuccessfulLogin, fpState, runFingerprintErrorFlash, startFingerprintAnimations, stopFingerprintAnimations]);

  const onSubmit = useCallback(
    async (data) => {
      try {
        setLoading(true);
        setFormError('');

        const email = data.email.trim();
        await signInWithEmail(email, data.password);
        await persistLoginCredentials(email, data.password, true);
        await completeSuccessfulLogin('password');
      } catch (error) {
        console.error(error);
        const code = error?.code;
        let message = 'Unable to sign in.';

        if (code === 'auth/user-not-found') {
          message = 'No account found with this email';
        } else if (code === 'auth/wrong-password') {
          message = 'Incorrect password';
        } else if (code === 'auth/too-many-requests') {
          message = 'Too many attempts. Please try again later';
        } else if (code === 'auth/network-request-failed') {
          message = 'Check your internet connection';
        } else if (error instanceof Error && error.message) {
          message = error.message;
        }

        setFormError(message);
      } finally {
        setLoading(false);
      }
    },
    [completeSuccessfulLogin],
  );

  const onGooglePress = useCallback(async () => {
    try {
      setGoogleLoading(true);
      setFormError('');

      if (!googlePromptAsync) {
        throw new Error('Google sign-in is not available until the OAuth client IDs are configured.');
      }

      const result = await googlePromptAsync();
      if (result.type !== 'success') {
        throw new Error('Google sign-in was cancelled.');
      }

      const idToken = result.authentication?.idToken ?? result.params?.id_token ?? null;
      const accessToken = result.authentication?.accessToken ?? result.params?.access_token ?? null;

      if (!idToken) {
        throw new Error('Google authentication did not return an ID token.');
      }

      await authenticateWithGoogle(idToken, accessToken);
      await completeSuccessfulLogin('google');
    } catch (error) {
      console.error(error);
      const message =
        error instanceof Error && /access blocked|access_blocked|403/i.test(error.message)
          ? 'Google sign-in is blocked in your OAuth console. Add this app as an allowed app/test user in Google Cloud Console, then try again.'
          : error instanceof Error
            ? error.message
            : 'Unable to continue with Google.';
      setFormError(message);
    } finally {
      setGoogleLoading(false);
    }
  }, [completeSuccessfulLogin, googlePromptAsync]);

  const fingerprintHint =
    fpState === 'scanning'
      ? 'Scanning…'
      : fpState === 'success'
        ? 'Fingerprint recognised'
        : fpState === 'error'
          ? 'Not recognised — try again'
          : 'Touch to sign in with fingerprint';

  const fingerprintButtonStyle =
    fpState === 'scanning'
      ? styles.fingerprintScanning
      : fpState === 'success'
        ? styles.fingerprintSuccess
        : fpState === 'error'
          ? styles.fingerprintError
          : styles.fingerprintIdle;

  const fingerprintIconColor =
    fpState === 'scanning'
        ? ColorsTheme.gold
      : fpState === 'success'
        ? ColorsTheme.tealLight
        : fpState === 'error'
          ? ColorsTheme.error
          : ColorsTheme.muted;

  const fingerprintHintStyle =
    fpState === 'scanning'
      ? styles.fingerprintHintScanning
      : fpState === 'success'
        ? styles.fingerprintHintSuccess
        : fpState === 'error'
          ? styles.fingerprintHintError
          : styles.fingerprintHintIdle;

  return (
    <SafeAreaView edges={['bottom']} style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContent}>
          <LinearGradient colors={[ColorsTheme.heroDark, ColorsTheme.tealLight]} style={styles.hero}>
            <View style={styles.heroContent}>
              <View style={styles.brandMark}>
                <Feather name="scissors" size={24} color={ColorsTheme.white} />
              </View>

              <Text style={styles.heroTitle}>
                Welcome to{'\n'}Lindal 
              </Text>
              <Text style={styles.heroSubtitle}>Fashion, tailored just for you</Text>
            </View>

            <View style={styles.decorativeRingOuter}>
              <View style={styles.decorativeRingInner}>
                <Feather name="target" size={18} color="rgba(201,151,58,0.45)" />
              </View>
            </View>
          </LinearGradient>

          <View style={styles.formSection}>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, value } }) => (
                <View style={styles.fieldWrap}>
                  <Text style={styles.fieldLabel}>EMAIL ADDRESS</Text>
                  <View style={[styles.inputBox, errors.email ? styles.inputBoxError : null]}>
                    <TextInput
                      placeholder="you@example.com"
                      placeholderTextColor={ColorsTheme.muted}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      autoCorrect={false}
                      value={value}
                      onChangeText={onChange}
                      style={styles.textInput}
                    />
                  </View>
                  {errors.email?.message ? <Text style={styles.fieldError}>{errors.email.message}</Text> : null}
                </View>
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, value } }) => (
                <View style={styles.fieldWrap}>
                  <Text style={styles.fieldLabel}>PASSWORD</Text>
                  <View style={[styles.inputBox, errors.password ? styles.inputBoxError : null]}>
                    <TextInput
                      placeholder="Your password"
                      placeholderTextColor={ColorsTheme.muted}
                      autoCapitalize="none"
                      autoCorrect={false}
                      secureTextEntry={!showPassword}
                      value={value}
                      onChangeText={onChange}
                      style={[styles.textInput, styles.passwordInput]}
                    />
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => setShowPassword((current) => !current)}
                      style={styles.passwordToggle}
                      activeOpacity={0.55}>
                      <Feather
                        name={showPassword ? 'eye-off' : 'eye'}
                        size={18}
                        color={ColorsTheme.muted}
                      />
                    </TouchableOpacity>
                  </View>
                  {errors.password?.message ? (
                    <Text style={styles.fieldError}>{errors.password.message}</Text>
                  ) : null}
                </View>
              )}
            />

            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/forgot-password')}
              style={styles.forgotPasswordButton}>
              <Text style={styles.forgotPasswordText}>Forgot password?</Text>
            </Pressable>

            {formError ? (
              <View style={styles.formErrorBox}>
                <Text style={styles.formErrorText}>{formError}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              accessibilityRole="button"
              activeOpacity={0.85}
              onPress={handleSubmit(onSubmit)}
              disabled={loading}
              style={[styles.primaryButton, loading ? styles.primaryButtonDisabled : null]}>
                {loading ? (
                <ActivityIndicator color={ColorsTheme.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Sign in</Text>
              )}
            </TouchableOpacity>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or continue with</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.bottomRow}>
              <TouchableOpacity
                accessibilityRole="button"
                activeOpacity={0.55}
                onPress={onGooglePress}
                disabled={googleLoading}
                style={styles.googleButton}>
                {googleLoading ? (
                  <ActivityIndicator color={ColorsTheme.inkSoft} />
                ) : (
                  <View style={styles.googleButtonContent}>
                    <View style={styles.googleBadge}>
                      <FontAwesome5 name="google" size={16} color="#4285F4" />
                    </View>
                    <View style={styles.googleTextGroup}>
                      <Text style={styles.googleLabel}>Continue with Google</Text>
                      <Text style={styles.googleSubLabel}>Fast, secure sign-in</Text>
                    </View>
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                activeOpacity={0.55}
                onPress={onFingerprintPress}
                style={[styles.fingerprintButton, fingerprintButtonStyle]}>
                <View style={styles.fingerprintInner}>
                  <Animated.View
                    style={[
                      styles.fingerprintIconWrap,
                      {
                        opacity: fpOpacityAnim,
                        transform: [{ scale: fpScaleAnim }],
                      },
                    ]}>
                    <MaterialCommunityIcons name="fingerprint" size={24} color={fingerprintIconColor} />
                  </Animated.View>
                </View>
              </TouchableOpacity>
            </View>

            <Text style={[styles.fingerprintHint, fingerprintHintStyle]}>{fingerprintHint}</Text>

            <View style={styles.signUpWrap}>
                <Text style={styles.signUpText}>
                Don&apos;t have an account?{' '}
                <Text onPress={() => router.push('/signup')} style={styles.signUpLink}>
                  Create one
                </Text>
              </Text>
            </View>

            <View style={styles.termsWrap}>
              <Text style={styles.termsText}>
                By continuing you agree to our{' '}
                <Text onPress={() => router.push('/terms')} style={styles.termsLink}>
                  Terms
                </Text>
                {' and '}
                <Text onPress={() => router.push('/privacy')} style={styles.termsLink}>
                  Privacy Policy
                </Text>
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: ColorsTheme.cream,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: ColorsTheme.cream,
  },
  hero: {
    paddingTop: SpacingTheme.xxl + SpacingTheme.xl,
    paddingBottom: SpacingTheme.xl + SpacingTheme.md,
    paddingHorizontal: SpacingTheme.xl,
    borderBottomRightRadius: 32,
    position: 'relative',
    overflow: 'hidden',
  },
  heroContent: {
    gap: SpacingTheme.sm,
  },
  brandMark: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: ColorsTheme.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    color: ColorsTheme.white,
    fontFamily: TypographyTheme.display,
    fontSize: 26,
    lineHeight: 34,
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.55)',
    fontFamily: TypographyTheme.body,
    fontSize: 12,
    lineHeight: 18,
  },
  decorativeRingOuter: {
    position: 'absolute',
    right: SpacingTheme.xl,
    bottom: SpacingTheme.xl + SpacingTheme.xs,
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
    borderColor: 'rgba(201,151,58,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  decorativeRingInner: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: 'rgba(201,151,58,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formSection: {
    paddingHorizontal: SpacingTheme.xl,
    paddingTop: SpacingTheme.xl + SpacingTheme.xs,
    paddingBottom: SpacingTheme.xl,
    gap: SpacingTheme.md,
  },
  fieldWrap: {
    gap: SpacingTheme.xs,
  },
  fieldLabel: {
    color: ColorsTheme.muted,
    fontFamily: TypographyTheme.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.7,
  },
  inputBox: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ColorsTheme.goldBorder,
    backgroundColor: ColorsTheme.white,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputBoxError: {
    borderColor: ColorsTheme.error,
  },
  textInput: {
    flex: 1,
    height: 48,
    color: ColorsTheme.ink,
    fontFamily: TypographyTheme.body,
    fontSize: 15,
  },
  passwordInput: {
    paddingRight: SpacingTheme.xs,
  },
  passwordToggle: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldError: {
    color: ColorsTheme.error,
    fontFamily: TypographyTheme.body,
    fontSize: 12,
    lineHeight: 18,
  },
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginTop: -SpacingTheme.xs,
  },
  forgotPasswordText: {
    color: ColorsTheme.gold,
    fontFamily: TypographyTheme.bodyMedium,
    fontSize: 12,
  },
  formErrorBox: {
    backgroundColor: ColorsTheme.errorPale,
    borderColor: ColorsTheme.error,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: SpacingTheme.md,
    paddingVertical: SpacingTheme.sm,
  },
  formErrorText: {
    color: ColorsTheme.error,
    fontFamily: TypographyTheme.body,
    fontSize: 12,
    lineHeight: 18,
  },
  primaryButton: {
    height: 52,
    borderRadius: 12,
    backgroundColor: ColorsTheme.gold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: ColorsTheme.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryButtonDisabled: {
    opacity: 0.75,
  },
  primaryButtonText: {
    color: ColorsTheme.white,
    fontFamily: TypographyTheme.bodyMedium,
    fontSize: 15,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTheme.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: ColorsTheme.goldBorder,
  },
  dividerText: {
    color: ColorsTheme.muted,
    fontFamily: TypographyTheme.body,
    fontSize: 12,
  },
  bottomRow: {
    flexDirection: 'row',
    gap: SpacingTheme.md,
    alignItems: 'center',
  },
  googleButton: {
    flex: 1,
    minHeight: 60,
    borderRadius: 18,
    backgroundColor: ColorsTheme.white,
    borderWidth: 1,
    borderColor: ColorsTheme.goldBorder,
    paddingHorizontal: SpacingTheme.md,
    paddingVertical: SpacingTheme.sm,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: ColorsTheme.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  googleButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: SpacingTheme.sm,
    width: '100%',
  },
  googleBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: ColorsTheme.goldPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleTextGroup: {
    flex: 1,
    gap: 2,
  },
  googleLabel: {
    color: ColorsTheme.inkSoft,
    fontFamily: TypographyTheme.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
  },
  googleSubLabel: {
    color: ColorsTheme.muted,
    fontFamily: TypographyTheme.body,
    fontSize: 10,
    lineHeight: 14,
  },
  fingerprintButton: {
    width: 60,
    height: 60,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fingerprintIdle: {
    backgroundColor: ColorsTheme.white,
    borderColor: ColorsTheme.goldBorder,
  },
  fingerprintScanning: {
    backgroundColor: ColorsTheme.goldPale,
    borderColor: ColorsTheme.gold,
    borderWidth: 1.5,
  },
  fingerprintSuccess: {
    backgroundColor: ColorsTheme.creamDark,
    borderColor: ColorsTheme.tealLight,
    borderWidth: 1.5,
  },
  fingerprintError: {
    backgroundColor: ColorsTheme.errorPale,
    borderColor: ColorsTheme.error,
    borderWidth: 1.5,
  },
  fingerprintIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fingerprintInner: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fingerprintHint: {
    textAlign: 'center',
    fontFamily: TypographyTheme.bodyMedium,
    fontSize: 11,
    lineHeight: 16,
  },
  fingerprintHintIdle: {
    color: ColorsTheme.muted,
  },
  fingerprintHintScanning: {
    color: ColorsTheme.gold,
  },
  fingerprintHintSuccess: {
    color: ColorsTheme.tealLight,
  },
  fingerprintHintError: {
    color: ColorsTheme.error,
  },
  signUpWrap: {
    marginTop: SpacingTheme.xs,
    alignItems: 'center',
  },
  signUpText: {
    textAlign: 'center',
    color: ColorsTheme.muted,
    fontFamily: TypographyTheme.body,
    fontSize: 12,
    lineHeight: 18,
  },
  signUpLink: {
    color: ColorsTheme.gold,
    fontFamily: TypographyTheme.bodyMedium,
  },
  termsWrap: {
    marginTop: SpacingTheme.md + SpacingTheme.xs,
    alignItems: 'center',
    paddingHorizontal: SpacingTheme.xs,
  },
  termsText: {
    textAlign: 'center',
    color: ColorsTheme.muted,
    fontFamily: TypographyTheme.body,
    fontSize: 11,
    lineHeight: 17,
  },
  termsLink: {
    color: ColorsTheme.gold,
    fontFamily: TypographyTheme.body,
  },
});

export { LoginScreen };
export default LoginScreen;
