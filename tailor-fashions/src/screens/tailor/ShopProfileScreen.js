import { useCallback, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useFocusEffect, useRouter } from 'expo-router';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { useAuthContext } from '@/src/contexts/auth-context';
import { useAuthStore } from '@/src/stores/auth-store';
import { getOnboardingResetStatus, getOnboardingResumeStep } from '@/src/lib/onboarding';
import { upsertUserProfile } from '@/src/services/firestore.service';
import { useVendorStore } from '@/src/store/tailorStore';
import { getVendorProfile, updateVendorProfile, uploadVendorImage } from '@/src/services/tailor.service';

const specialties = ['Bridal', 'Kente', 'Corporate', 'Traditional', 'Casual', 'Aso-oke', 'Maternity', 'Kids wear', 'Embroidery', 'Custom tailoring'];
const experienceOptions = ['1 year', '2 years', '3 years', '4 years', '5 years', '6+ years'];

const schema = z.object({
  shopName: z.string().min(1, 'Shop name is required'),
  bio: z.string().min(1, 'Bio is required'),
  location: z.string().min(1, 'Location is required'),
  experienceYears: z.string().min(1, 'Select years of experience'),
});

function InputField({ label, error, styleProp, ...props }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label.toUpperCase()}</Text>
      <TextInput placeholderTextColor={Colors.muted} style={[styles.input, styleProp, error ? styles.inputError : null]} {...props} />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

function Chip({ label, selected, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, selected ? styles.chipActive : styles.chipInactive]}>
      <Text style={[styles.chipText, selected ? styles.chipTextActive : styles.chipTextInactive]}>{label}</Text>
    </Pressable>
  );
}

export function ShopProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signOutUser } = useAuthContext();
  const authUid = useAuthStore((state) => state.firebaseUid ?? state.profile?.uid);
  const authProfile = useAuthStore((state) => state.profile);
  const patchProfile = useAuthStore((state) => state.patchProfile);
  const tailorProfile = useVendorStore((state) => state.tailorProfile);
  const setTailorProfile = useVendorStore((state) => state.setTailorProfile);
  const [activeTab, setActiveTab] = useState('Portfolio');
  const [portfolioImages, setPortfolioImages] = useState([]);
  const [specialtyValues, setSpecialtyValues] = useState([]);
  const [acceptingOrders, setAcceptingOrders] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [localProfilePhoto, setLocalProfilePhoto] = useState(null);
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [pickerMode, setPickerMode] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('Mobile Money');
  const [payoutAccountName, setPayoutAccountName] = useState('');
  const [payoutAccountNumber, setPayoutAccountNumber] = useState('');
  const [localPortfolioImages, setLocalPortfolioImages] = useState([]);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      shopName: '',
      bio: '',
      location: '',
      experienceYears: '',
    },
  });

  const shopName = watch('shopName');
  const location = watch('location');
  const experienceYears = watch('experienceYears');

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      const load = async () => {
        if (!authUid) {
          setLoading(false);
          return;
        }

        try {
          const profile = await getVendorProfile(authUid);
          if (!mounted || !profile) {
            setLoading(false);
            return;
          }

          setTailorProfile(profile);
          setPortfolioImages(profile.portfolioImages || []);
          setSpecialtyValues(profile.specialties || []);
          setAcceptingOrders(profile.acceptingOrders ?? true);
          setPaymentMethod(profile.payoutMethod || 'Mobile Money');
          setPayoutAccountName(profile.payoutAccountName || '');
          setPayoutAccountNumber(profile.payoutAccountNumber || '');
          reset({
            shopName: profile.shopName || profile.fullName || '',
            bio: profile.bio || '',
            location: profile.location || '',
            experienceYears: profile.experienceYears || '',
          });
        } catch (err) {
          console.error('[ShopProfileScreen] Failed to load profile', {
            authUid,
            error: err,
          });
          Alert.alert('Could not load profile', err instanceof Error ? err.message : 'Please try again.');
        } finally {
          if (mounted) {
            setLoading(false);
          }
        }
      };

      void load();

      return () => {
        mounted = false;
      };
    }, [authUid, reset, setTailorProfile]),
  );

  const initials = useMemo(() => {
    const source = shopName || tailorProfile?.shopName || 'Vendor';
    return source
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  }, [shopName, tailorProfile?.shopName]);

  const profilePhoto = localProfilePhoto || tailorProfile?.profilePhoto || tailorProfile?.photoURL || null;
  const portfolioItems = [...portfolioImages, ...localPortfolioImages];
  const rating = Number(tailorProfile?.rating ?? 0).toFixed(1);
  const reviewCount = Number(tailorProfile?.reviewCount ?? 0);
  const experienceLabel = tailorProfile?.experienceYears || experienceYears || 'Experience';
  const payoutMask = tailorProfile?.payoutAccountMask || (payoutAccountNumber ? `********${String(payoutAccountNumber).slice(-4)}` : '********1234');

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.[0]?.uri || !authUid) {
      return;
    }

    try {
      setPhotoUploading(true);
      const uri = result.assets[0].uri;
      const remote = await uploadVendorImage(uri, `tailorProfiles/${authUid}/profile_${Date.now()}.jpg`);
      if (typeof remote === 'string' && remote.startsWith('data:')) {
        setLocalProfilePhoto(remote);
        setTailorProfile({ ...tailorProfile, profilePhoto: remote });
        Alert.alert('Saved locally', 'The profile photo could not sync to cloud storage, so it will stay on this device for now.');
        return;
      }

      setLocalProfilePhoto(null);
      await updateVendorProfile(authUid, { profilePhoto: remote });
      setTailorProfile({ ...tailorProfile, profilePhoto: remote });
    } catch (err) {
      console.error('[ShopProfileScreen] Failed to upload profile photo', {
        authUid,
        error: err,
      });
      Alert.alert('Upload failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setPhotoUploading(false);
    }
  };

  const addPortfolioImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.[0]?.uri || !authUid) {
      return;
    }

    try {
      const uri = result.assets[0].uri;
      const remote = await uploadVendorImage(uri, `tailorProfiles/${authUid}/portfolio_${Date.now()}.jpg`);
      if (typeof remote === 'string' && remote.startsWith('data:')) {
        setLocalPortfolioImages((current) => [...current, remote].slice(0, 9));
        Alert.alert('Saved locally', 'This portfolio image could not sync to cloud storage, so it will stay on this device for now.');
        return;
      }

      const next = [...portfolioImages, remote].slice(0, 9);
      setPortfolioImages(next);
      await updateVendorProfile(authUid, { portfolioImages: next });
      setTailorProfile({ ...tailorProfile, portfolioImages: next });
    } catch (err) {
      console.error('[ShopProfileScreen] Failed to add portfolio image', {
        authUid,
        error: err,
      });
      Alert.alert('Could not add photo', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  const removePortfolioImage = (index) => {
    Alert.alert('Remove photo?', 'This will remove the image from your portfolio.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          if (!authUid) return;
          if (index < portfolioImages.length) {
            const next = portfolioImages.filter((_, itemIndex) => itemIndex !== index);
            setPortfolioImages(next);
            await updateVendorProfile(authUid, { portfolioImages: next });
            setTailorProfile({ ...tailorProfile, portfolioImages: next });
            return;
          }

          const localIndex = index - portfolioImages.length;
          setLocalPortfolioImages((current) => current.filter((_, itemIndex) => itemIndex !== localIndex));
        },
      },
    ]);
  };

  const toggleSpecialty = (item) => {
    setSpecialtyValues((current) => (current.includes(item) ? current.filter((value) => value !== item) : [...current, item]));
  };

  const saveChanges = async (values) => {
    if (!authUid) return;

    try {
      setSaving(true);
      await updateVendorProfile(authUid, {
        shopName: values.shopName,
        bio: values.bio,
        location: values.location,
        experienceYears: values.experienceYears,
        specialties: specialtyValues,
        acceptingOrders,
      });
      setTailorProfile({
        ...tailorProfile,
        shopName: values.shopName,
        bio: values.bio,
        location: values.location,
        experienceYears: values.experienceYears,
        specialties: specialtyValues,
        acceptingOrders,
      });
      Alert.alert('Success', 'Shop updated');
    } catch (err) {
      console.error('[ShopProfileScreen] Failed to save shop changes', {
        authUid,
        values,
        specialtyValues,
        acceptingOrders,
        error: err,
      });
      Alert.alert('Could not save', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const savePayout = async () => {
    if (!authUid) return;

    try {
      await updateVendorProfile(authUid, {
        payoutMethod: paymentMethod,
        payoutAccountName,
        payoutAccountNumber,
        payoutAccountMask: payoutAccountNumber ? `********${String(payoutAccountNumber).slice(-4)}` : '********1234',
      });
      setTailorProfile({
        ...tailorProfile,
        payoutMethod: paymentMethod,
        payoutAccountName,
        payoutAccountNumber,
        payoutAccountMask: payoutAccountNumber ? `********${String(payoutAccountNumber).slice(-4)}` : '********1234',
      });
      setPayoutOpen(false);
    } catch (err) {
      console.error('[ShopProfileScreen] Failed to update payout method', {
        authUid,
        paymentMethod,
        payoutAccountName,
        error: err,
      });
      Alert.alert('Could not update payout method', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  const openSetup = () => {
    const step = getOnboardingResumeStep(authProfile ?? undefined);
    router.push({ pathname: '/vendor', params: { step: String(step) } });
  };

  const resetSetup = () => {
    const profile = authProfile ?? null;
    if (!profile) {
      return;
    }

    Alert.alert(
      'Reset setup',
      'This will restart your onboarding from the beginning. Your shop profile data will remain saved until you update it again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              await upsertUserProfile({
                ...profile,
                onboardingStatus: getOnboardingResetStatus(profile.role),
                profileComplete: false,
                updatedAt: new Date().toISOString(),
              });
              patchProfile({
                onboardingStatus: getOnboardingResetStatus(profile.role),
                profileComplete: false,
              });
              router.push({ pathname: '/vendor', params: { step: '0' } });
            } catch (error) {
              Alert.alert('Could not reset setup', error instanceof Error ? error.message : 'Please try again.');
            }
          },
        },
      ],
    );
  };

  const handleLogout = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out of your vendor account?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOutUser();
            router.replace('/login');
          } catch (err) {
            console.error('[ShopProfileScreen] Failed to sign out vendor', { authUid, error: err });
            Alert.alert('Could not sign out', err instanceof Error ? err.message : 'Please try again.');
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.scaffold}>
      <LinearGradient
        colors={[Colors.heroDark, Colors.heroGreen]}
        style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <Pressable onPress={pickImage} style={styles.photoWrap}>
          {profilePhoto ? (
            <Image source={{ uri: profilePhoto }} style={styles.photo} placeholder={{ color: Colors.goldPale }} contentFit="cover" />
          ) : (
            <View style={styles.photoFallback}>
              <Text style={styles.initials}>{initials}</Text>
            </View>
          )}
          <View style={styles.cameraBadge}>
            <Ionicons name={photoUploading ? 'hourglass' : 'camera'} size={11} color={Colors.white} />
          </View>
        </Pressable>
        <Text style={styles.shopTitle}>{shopName || tailorProfile?.shopName || 'Service studio'}</Text>
        <Text style={styles.locationText}>{location || tailorProfile?.location || 'Location not set'}</Text>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{rating} *</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{reviewCount}</Text>
            <Text style={styles.statLabel}>Reviews</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{experienceLabel}</Text>
            <Text style={styles.statLabel}>Experience</Text>
          </View>
        </View>

        {tailorProfile?.isVerified ? (
          <View style={styles.verifiedPill}>
          <Text style={styles.verifiedText}>Verified business</Text>
        </View>
        ) : null}
      </LinearGradient>

      <View style={styles.tabShell}>
        {['Portfolio', 'Settings', 'Payout'].map((tab) => {
          const active = activeTab === tab;
          return (
            <Pressable
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[styles.tabPill, active ? styles.tabActive : styles.tabInactive]}>
              <Text style={[styles.tabText, active ? styles.tabTextActive : styles.tabTextInactive]}>{tab}</Text>
            </Pressable>
          );
        })}
      </View>

      {activeTab === 'Portfolio' ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.portfolioContent}>
          <View style={styles.portfolioGrid}>
            {Array.from({ length: 9 }).map((_, index) => {
              const uri = portfolioItems[index];
              if (uri) {
                return (
                  <Pressable key={`${uri}-${index}`} onLongPress={() => removePortfolioImage(index)} style={styles.portfolioSlot}>
                    <Image source={{ uri }} style={styles.portfolioImage} placeholder={{ color: Colors.creamDark }} contentFit="cover" />
                  </Pressable>
                );
              }

              return (
                <Pressable key={`empty-${index}`} onPress={addPortfolioImage} style={styles.portfolioEmpty}>
                  <Ionicons name="add" size={18} color={Colors.muted} />
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.counter}>{portfolioItems.length} / 9 photos</Text>
        </ScrollView>
      ) : null}

      {activeTab === 'Settings' ? (
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.settingsContent}>
          {loading ? <Text style={styles.helperText}>Loading profile...</Text> : null}
          <Controller
            control={control}
            name="shopName"
            render={({ field: { onChange, onBlur, value } }) => (
              <InputField label="Shop name" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.shopName?.message} />
            )}
          />
          <Controller
            control={control}
            name="bio"
            render={({ field: { onChange, onBlur, value } }) => (
              <InputField
                label="Bio"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.bio?.message}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                styleProp={styles.textArea}
              />
            )}
          />
          <Controller
            control={control}
            name="location"
            render={({ field: { onChange, onBlur, value } }) => (
              <InputField label="Location" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.location?.message} />
            )}
          />

          <Text style={styles.sectionLabel}>Specialties</Text>
          <View style={styles.chipGrid}>
            {specialties.map((item) => (
              <Chip key={item} label={item} selected={specialtyValues.includes(item)} onPress={() => toggleSpecialty(item)} />
            ))}
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>YEARS OF EXPERIENCE</Text>
            <Pressable onPress={() => setPickerMode('experience')} style={styles.dropdown}>
              <Text style={styles.dropdownText}>{experienceYears || 'Select years of experience'}</Text>
              <Ionicons name="chevron-down" size={16} color={Colors.muted} />
            </Pressable>
            {errors.experienceYears ? <Text style={styles.errorText}>{errors.experienceYears.message}</Text> : null}
          </View>

          <View style={styles.toggleRow}>
            <View style={styles.toggleBody}>
              <Text style={styles.toggleTitle}>Accepting new orders</Text>
              <Text style={styles.toggleHelper}>Customers see a currently not accepting orders banner when this is off.</Text>
            </View>
            <Switch
              trackColor={{ false: Colors.creamDark, true: Colors.gold }}
              thumbColor={Colors.white}
              value={acceptingOrders}
              onValueChange={setAcceptingOrders}
            />
          </View>

          <Pressable onPress={handleSubmit(saveChanges)} style={[styles.primaryButton, saving ? styles.disabledButton : null]}>
            <Text style={styles.primaryButtonText}>{saving ? 'Saving...' : 'Save changes'}</Text>
          </Pressable>

          <Text style={styles.sectionLabel}>Account</Text>
          <Pressable onPress={openSetup} style={styles.setupButton}>
            <Ionicons name="sparkles-outline" size={16} color={Colors.gold} />
            <Text style={styles.setupButtonText}>Continue setup</Text>
          </Pressable>
          <Pressable onPress={resetSetup} style={styles.setupResetButton}>
            <Ionicons name="refresh-outline" size={16} color={Colors.error} />
            <Text style={styles.setupResetText}>Reset setup</Text>
          </Pressable>
          <Pressable onPress={handleLogout} style={styles.logoutButton}>
            <Ionicons name="log-out-outline" size={16} color={Colors.error} />
            <Text style={styles.logoutText}>Sign out</Text>
          </Pressable>
        </ScrollView>
      ) : null}

      {activeTab === 'Payout' ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.payoutContent}>
          <View style={styles.payoutCard}>
            <Text style={styles.allCaps}>Current payout method</Text>
            <Text style={styles.payoutMethod}>{paymentMethod}</Text>
            <Text style={styles.payoutMask}>{payoutMask}</Text>
            <Pressable onPress={() => setPayoutOpen(true)}>
              <Text style={styles.editLink}>Edit</Text>
            </Pressable>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              StitchMarket charges a 10% platform fee per completed order. Your payout is calculated automatically.
            </Text>
          </View>
        </ScrollView>
      ) : null}

      <Modal visible={pickerMode !== null} transparent animationType="fade" onRequestClose={() => setPickerMode(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPickerMode(null)}>
          <View style={styles.modalSheet}>
            {pickerMode === 'experience'
              ? experienceOptions.map((item) => (
                  <Pressable
                    key={item}
                    onPress={() => {
                      setValue('experienceYears', item, { shouldValidate: true });
                      setPickerMode(null);
                    }}
                    style={styles.modalRow}>
                    <Text style={styles.modalText}>{item}</Text>
                  </Pressable>
                ))
              : ['Mobile Money', 'Bank Account'].map((item) => (
                  <Pressable
                    key={item}
                    onPress={() => {
                      setPaymentMethod(item);
                      setPickerMode(null);
                    }}
                    style={styles.modalRow}>
                    <Text style={styles.modalText}>{item}</Text>
                  </Pressable>
                ))}
          </View>
        </Pressable>
      </Modal>

      <Modal visible={payoutOpen} transparent animationType="slide" onRequestClose={() => setPayoutOpen(false)}>
        <Pressable style={styles.payoutBackdrop} onPress={() => setPayoutOpen(false)}>
          <Pressable style={styles.payoutSheet} onPress={() => undefined}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Edit payout method</Text>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Method</Text>
            <Pressable onPress={() => setPickerMode('method')} style={styles.dropdown}>
              <Text style={styles.dropdownText}>{paymentMethod}</Text>
              <Ionicons name="chevron-down" size={16} color={Colors.muted} />
            </Pressable>
            </View>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Account name</Text>
              <TextInput
                value={payoutAccountName}
                onChangeText={setPayoutAccountName}
                placeholderTextColor={Colors.muted}
                placeholder="Account name"
                style={styles.input}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Account number / wallet number</Text>
              <TextInput
                value={payoutAccountNumber}
                onChangeText={setPayoutAccountNumber}
                placeholderTextColor={Colors.muted}
                placeholder="Enter account number"
                style={styles.input}
              />
            </View>
            <Pressable onPress={savePayout} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Save payout method</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scaffold: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  photoWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.goldPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  photoFallback: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.goldPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 24,
  },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shopTitle: {
    marginTop: 10,
    color: Colors.white,
    fontFamily: Typography.display,
    fontSize: 20,
  },
  locationText: {
    marginTop: 3,
    color: 'rgba(255,255,255,0.55)',
    fontFamily: Typography.body,
    fontSize: 12,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    marginTop: 14,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 16,
  },
  statLabel: {
    marginTop: 2,
    color: 'rgba(255,255,255,0.55)',
    fontFamily: Typography.body,
    fontSize: 10,
  },
  verifiedPill: {
    marginTop: 12,
    backgroundColor: 'rgba(45,148,121,0.2)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  verifiedText: {
    color: Colors.tealLight,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
  },
  tabShell: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    backgroundColor: Colors.cream,
  },
  tabPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    paddingVertical: 8,
    borderWidth: 1,
  },
  tabActive: {
    backgroundColor: Colors.gold,
    borderColor: Colors.gold,
  },
  tabInactive: {
    backgroundColor: Colors.white,
    borderColor: Colors.goldBorder,
  },
  tabText: {
    fontSize: 12,
  },
  tabTextActive: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
  },
  tabTextInactive: {
    color: Colors.muted,
    fontFamily: Typography.body,
  },
  portfolioContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  portfolioGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
  },
  portfolioSlot: {
    width: '33.33%',
    aspectRatio: 1,
  },
  portfolioImage: {
    width: '100%',
    height: '100%',
    borderRadius: 4,
    backgroundColor: Colors.creamDark,
  },
  portfolioEmpty: {
    width: '33.33%',
    aspectRatio: 1,
    backgroundColor: Colors.creamDark,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counter: {
    marginTop: 10,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
    textAlign: 'center',
  },
  settingsContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  field: {
    marginTop: 14,
  },
  fieldLabel: {
    marginBottom: 8,
    color: Colors.muted,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.7,
  },
  input: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.ink,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  textArea: {
    minHeight: 92,
  },
  inputError: {
    borderColor: Colors.error,
  },
  errorText: {
    marginTop: 6,
    color: Colors.error,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: Colors.goldPale,
  },
  chipInactive: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
  },
  chipText: {
    fontSize: 11,
  },
  chipTextActive: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
  },
  chipTextInactive: {
    color: Colors.inkSoft,
    fontFamily: Typography.body,
  },
  sectionLabel: {
    marginTop: 20,
    marginBottom: 8,
    color: Colors.muted,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.7,
  },
  dropdown: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    borderRadius: 12,
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: {
    color: Colors.ink,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  toggleRow: {
    marginTop: 14,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleBody: {
    flex: 1,
    paddingRight: 12,
  },
  toggleTitle: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  toggleHelper: {
    marginTop: 4,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  primaryButton: {
    marginTop: 16,
    height: 52,
    borderRadius: 12,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 15,
  },
  disabledButton: {
    opacity: 0.75,
  },
  payoutContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  payoutCard: {
    backgroundColor: Colors.goldPale,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    borderRadius: 12,
    padding: 14,
  },
  allCaps: {
    color: Colors.muted,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.7,
  },
  payoutMethod: {
    marginTop: 8,
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  payoutMask: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
  },
  editLink: {
    marginTop: 10,
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 12,
  },
  infoBox: {
    marginTop: 14,
    backgroundColor: Colors.goldPale,
    borderRadius: 12,
    padding: 14,
  },
  infoText: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
    lineHeight: 18,
  },
  logoutButton: {
    marginTop: 8,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.errorPale,
    backgroundColor: Colors.errorPale,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  logoutText: {
    color: Colors.error,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  setupButton: {
    marginTop: 4,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  setupButtonText: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  setupResetButton: {
    marginTop: 8,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.errorPale,
    backgroundColor: Colors.errorPale,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  setupResetText: {
    color: Colors.error,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 12,
  },
  modalRow: {
    paddingVertical: 12,
  },
  modalText: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  payoutBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  payoutSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 999,
    backgroundColor: Colors.creamDark,
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
    marginBottom: 12,
  },
  helperText: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
  },
});

export default ShopProfileScreen;
