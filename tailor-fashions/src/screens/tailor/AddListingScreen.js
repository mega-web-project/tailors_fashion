import { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { useAuthStore } from '@/src/stores/auth-store';
import { useVendorStore } from '@/src/store/tailorStore';
import { calculateCommission, createVendorListing, formatGHS, updateListing } from '@/src/services/tailor.service';

const categories = ['Ankara', 'Bridal', 'Kente', 'Corporate', 'Casual', 'Traditional', 'Aso-oke', 'Maternity', 'Kids wear', 'Embroidery'];
const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Custom'];

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  price: z.preprocess((value) => Number(value), z.number().positive('Enter a valid price')),
  category: z.string().min(1, 'Category is required'),
  fabricType: z.string().min(1, 'Fabric type is required'),
  description: z.string().min(1, 'Description is required'),
  allowCustomSizing: z.boolean(),
  sizes: z.array(z.string()).min(1, 'Select at least one size'),
});

function InputField({ label, error, styleProp, ...props }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label.toUpperCase()}</Text>
      <TextInput
        placeholderTextColor={Colors.muted}
        style={[styles.input, styleProp, error ? styles.inputError : null]}
        {...props}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

function Chip({ label, selected, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, selected ? styles.chipSelected : styles.chipIdle]}>
      <Text style={[styles.chipText, selected ? styles.chipTextSelected : styles.chipTextIdle]}>{label}</Text>
    </Pressable>
  );
}

function StepChip({ text }) {
  return (
    <View style={styles.stepChip}>
      <Text style={styles.stepChipText}>{text}</Text>
    </View>
  );
}

export function AddListingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const authUid = useAuthStore((state) => state.firebaseUid ?? state.profile?.uid);
  const listings = useVendorStore((state) => state.listings);
  const [step, setStep] = useState(1);
  const [photos, setPhotos] = useState([]);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dressId = Array.isArray(params.dressId) ? params.dressId[0] : params.dressId;
  const existingListing = dressId ? listings.find((item) => item.id === dressId) : null;

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    trigger,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onChange',
    defaultValues: {
      title: '',
      price: '',
      category: '',
      fabricType: '',
      description: '',
      allowCustomSizing: false,
      sizes: [],
    },
  });

  const title = watch('title');
  const price = Number(watch('price') || 0);
  const category = watch('category');
  const description = watch('description');
  const selectedSizes = watch('sizes') || [];
  const commission = useMemo(() => calculateCommission(price), [price]);

  useEffect(() => {
    if (!existingListing) {
      return;
    }

    reset({
      title: existingListing.title || '',
      price: String(existingListing.price || ''),
      category: existingListing.category || '',
      fabricType: existingListing.fabricType || '',
      description: existingListing.description || '',
      allowCustomSizing: Boolean(existingListing.allowCustomSizing),
      sizes: existingListing.sizes || [],
    });
    setPhotos(existingListing.photos || []);
  }, [existingListing, reset]);

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.85,
      base64: true,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      const asset = result.assets[0];
      setPhotos((current) =>
        [
          ...current,
          {
            uri: asset.uri,
            base64: asset.base64 || '',
            mimeType: asset.mimeType || 'image/jpeg',
          },
        ].slice(0, 9),
      );
    }
  };

  const handleContinue = async () => {
    const valid = await trigger(['title', 'price', 'category', 'fabricType', 'description', 'sizes']);
    if (!valid) {
      return;
    }
    if (photos.length < 1) {
      Alert.alert('Add at least one photo', 'Customers need a photo to preview your listing.');
      return;
    }
    setStep(2);
  };

  const onPublish = async (values) => {
    if (!authUid) {
      Alert.alert('Missing account', 'Please sign in again.');
      return;
    }

    try {
      setLoading(true);
      if (existingListing) {
        await updateListing(existingListing.id, {
          title: values.title,
          description: values.description,
          category: values.category,
          price: values.price,
          fabricType: values.fabricType,
          sizes: values.sizes,
          allowCustomSizing: values.allowCustomSizing,
        });
      } else {
        await createVendorListing(
          authUid,
          {
            title: values.title,
            description: values.description,
            category: values.category,
            price: values.price,
            fabricType: values.fabricType,
            sizes: values.sizes,
            allowCustomSizing: values.allowCustomSizing,
          },
          photos,
        );
      }

      router.replace('/tailor-listings');
    } catch (err) {
      console.error('[AddListingScreen] Failed to publish listing', {
        authUid,
        dressId: existingListing?.id || null,
        photoCount: photos.length,
        error: err,
      });
      Alert.alert('Could not publish', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const selectedCategory = category;

  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={18} color={Colors.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Add listing</Text>
      </View>

      <View style={styles.progressWrap}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${(step / 2) * 100}%` }]} />
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}>
        <StepChip text={`Step ${step} of 2`} />

        {step === 1 ? (
          <>
            <Text style={styles.screenTitle}>Dress details</Text>

            <View style={styles.photoGrid}>
              {Array.from({ length: Math.max(6, Math.min(9, photos.length + 1)) }).map((_, index) => {
                const photo = photos[index];
                const uri = typeof photo === 'string' ? photo : photo?.uri;
                if (uri) {
                  return (
                    <Pressable key={`${uri}-${index}`} style={styles.photoSlot}>
                      <Image source={{ uri }} style={styles.photo} placeholder={{ color: Colors.creamDark }} contentFit="cover" />
                      <Pressable
                        onPress={() => setPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index))}
                        style={styles.removePhoto}>
                        <Text style={styles.removePhotoText}>x</Text>
                      </Pressable>
                    </Pressable>
                  );
                }

                if (index >= 9) {
                  return null;
                }

                return (
                  <Pressable key={`empty-${index}`} onPress={pickPhoto} style={styles.emptyPhoto}>
                    <Ionicons name="add" size={18} color={Colors.muted} />
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.photoCount}>{photos.length} / 9 photos</Text>

            <Controller
              control={control}
              name="title"
              render={({ field: { onChange, onBlur, value } }) => (
                <InputField label="Listing title" placeholder="e.g. Ankara wrap dress" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.title?.message} />
              )}
            />
            <Controller
              control={control}
              name="price"
              render={({ field: { onChange, onBlur, value } }) => (
                <InputField
                  label="Price (GHS)"
                  placeholder="e.g. 320"
                  keyboardType="decimal-pad"
                  value={String(value)}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.price?.message}
                />
              )}
            />

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>CATEGORY</Text>
              <Pressable onPress={() => setCategoryOpen(true)} style={[styles.dropdown, errors.category ? styles.inputError : null]}>
                <Text style={[styles.dropdownText, selectedCategory ? styles.dropdownValue : null]}>
                  {selectedCategory || 'Select a category'}
                </Text>
                <Ionicons name="chevron-down" size={16} color={Colors.muted} />
              </Pressable>
              {errors.category ? <Text style={styles.errorText}>{errors.category.message}</Text> : null}
            </View>

            <Controller
              control={control}
              name="fabricType"
              render={({ field: { onChange, onBlur, value } }) => (
                <InputField label="Fabric type" placeholder="e.g. Ankara cotton, chiffon, lace" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.fabricType?.message} />
              )}
            />
            <Controller
              control={control}
              name="description"
              render={({ field: { onChange, onBlur, value } }) => (
                <InputField
                  label="Description"
                  placeholder="Describe the dress, special features, care instructions..."
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.description?.message}
                  multiline
                  numberOfLines={5}
                  textAlignVertical="top"
                  styleProp={styles.textArea}
                />
              )}
            />

            <Text style={styles.sectionLabel}>AVAILABLE SIZES</Text>
            <View style={styles.chipWrap}>
              {sizes.map((size) => {
                const selected = selectedSizes.includes(size);
                return (
                  <Chip
                    key={size}
                    label={size}
                    selected={selected}
                    onPress={() => {
                      const next = selected ? selectedSizes.filter((item) => item !== size) : [...selectedSizes, size];
                      setValue('sizes', next, { shouldValidate: true });
                    }}
                  />
                );
              })}
            </View>
            {errors.sizes ? <Text style={styles.errorText}>{errors.sizes.message}</Text> : null}
            <Text style={styles.helperText}>Select all sizes you can make for this dress</Text>

            <View style={styles.toggleRow}>
              <View style={styles.toggleBody}>
                <Text style={styles.toggleTitle}>Allow custom sizing</Text>
                <Text style={styles.toggleHelper}>Customers can order using their saved measurements</Text>
              </View>
              <Controller
                control={control}
                name="allowCustomSizing"
                render={({ field: { onChange, value } }) => (
                  <Switch
                    trackColor={{ false: Colors.creamDark, true: Colors.gold }}
                    thumbColor={Colors.white}
                    value={Boolean(value)}
                    onValueChange={onChange}
                  />
                )}
              />
            </View>

            <Pressable onPress={handleContinue} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Continue to preview</Text>
            </Pressable>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <StepChip text="Step 2 of 2" />
            <Text style={styles.screenTitle}>Preview & publish</Text>
            <Text style={styles.subtitle}>This is how your listing will appear to customers.</Text>

            <View style={styles.previewCard}>
              <Image
                source={{ uri: photos[0]?.uri || existingListing?.photos?.[0] || '' }}
                style={styles.previewImage}
                placeholder={{ color: Colors.creamDark }}
                contentFit="cover"
              />
              <View style={styles.previewInfo}>
                <Text style={styles.previewTitle}>{title || 'Listing title'}</Text>
                <Text style={styles.previewPrice}>{formatGHS(price || 0)}</Text>
                <View style={styles.previewChipRow}>
                  <View style={styles.previewChip}>
                    <Text style={styles.previewChipText}>{selectedCategory || 'Category'}</Text>
                  </View>
                  {selectedSizes.map((item) => (
                    <View key={item} style={styles.previewChip}>
                      <Text style={styles.previewChipText}>{item}</Text>
                    </View>
                  ))}
                </View>
                <Text style={styles.previewDescription} numberOfLines={3}>
                  {description || 'Your description preview will appear here.'}
                </Text>
              </View>
            </View>

            <View style={styles.breakdownBox}>
              <Text style={styles.breakdownTitle}>Earnings breakdown</Text>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>Listing price</Text>
                <Text style={styles.breakdownValue}>{formatGHS(price || 0)}</Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>Platform fee (10%)</Text>
                <Text style={styles.breakdownError}>- {formatGHS(commission.platformFee)}</Text>
              </View>
              <View style={styles.breakdownDivider} />
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownEarnsLabel}>You receive</Text>
                <Text style={styles.breakdownEarns}>{formatGHS(commission.tailorEarns)}</Text>
              </View>
              <Text style={styles.breakdownNote}>Fee is only charged when an order is completed.</Text>
            </View>

            <Pressable
              disabled={loading}
              onPress={handleSubmit(onPublish)}
              style={[styles.primaryButton, loading ? styles.buttonDisabled : null]}>
              <Text style={styles.primaryButtonText}>{loading ? 'Publishing...' : 'Publish listing'}</Text>
            </Pressable>

            <Pressable onPress={() => setStep(1)} style={styles.outlineButton}>
              <Text style={styles.outlineButtonText}>Go back & edit</Text>
            </Pressable>
          </>
        ) : null}
      </ScrollView>

      <Modal visible={categoryOpen} transparent animationType="fade" onRequestClose={() => setCategoryOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setCategoryOpen(false)}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Select category</Text>
            {categories.map((item) => (
              <Pressable
                key={item}
                onPress={() => {
                  setValue('category', item, { shouldValidate: true });
                  setCategoryOpen(false);
                }}
                style={styles.modalRow}>
                <Text style={styles.modalRowText}>{item}</Text>
              </Pressable>
            ))}
          </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 18,
  },
  progressWrap: {
    paddingHorizontal: 16,
    paddingTop: 2,
  },
  progressTrack: {
    height: 4,
    borderRadius: 999,
    backgroundColor: Colors.creamDark,
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    borderRadius: 999,
    backgroundColor: Colors.gold,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 36,
  },
  stepChip: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.goldPale,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 16,
  },
  stepChipText: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
  },
  screenTitle: {
    marginTop: 10,
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 20,
  },
  subtitle: {
    marginTop: 4,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  photoGrid: {
    marginTop: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoSlot: {
    width: '31.5%',
    aspectRatio: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
  },
  removePhoto: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removePhotoText: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 8,
    lineHeight: 10,
  },
  emptyPhoto: {
    width: '31.5%',
    aspectRatio: 1,
    borderRadius: 10,
    backgroundColor: Colors.creamDark,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.goldLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoCount: {
    marginTop: 8,
    textAlign: 'center',
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 10,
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
    minHeight: 120,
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
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  dropdownValue: {
    color: Colors.ink,
  },
  sectionLabel: {
    marginTop: 20,
    marginBottom: 8,
    color: Colors.muted,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.7,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipSelected: {
    backgroundColor: Colors.goldPale,
  },
  chipIdle: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
  },
  chipText: {
    fontSize: 11,
  },
  chipTextSelected: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
  },
  chipTextIdle: {
    color: Colors.inkSoft,
    fontFamily: Typography.body,
  },
  helperText: {
    marginTop: 8,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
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
    backgroundColor: Colors.gold,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 15,
  },
  buttonDisabled: {
    opacity: 0.75,
  },
  outlineButton: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    borderRadius: 12,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  outlineButtonText: {
    color: Colors.inkSoft,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  previewCard: {
    marginTop: 14,
    backgroundColor: Colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    shadowColor: Colors.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  previewImage: {
    width: '100%',
    height: 200,
    backgroundColor: Colors.creamDark,
  },
  previewInfo: {
    padding: 14,
  },
  previewTitle: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 16,
  },
  previewPrice: {
    marginTop: 4,
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 18,
  },
  previewChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  previewChip: {
    backgroundColor: Colors.goldPale,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  previewChipText: {
    color: Colors.pendingText,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
  },
  previewDescription: {
    marginTop: 10,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
    lineHeight: 18,
  },
  breakdownBox: {
    marginTop: 14,
    backgroundColor: Colors.goldPale,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    borderRadius: 12,
    padding: 14,
  },
  breakdownTitle: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
    marginBottom: 10,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  breakdownLabel: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  breakdownValue: {
    color: Colors.ink,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  breakdownError: {
    color: Colors.error,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  breakdownDivider: {
    height: 0.5,
    backgroundColor: Colors.goldBorder,
    marginVertical: 4,
  },
  breakdownEarnsLabel: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  breakdownEarns: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  breakdownNote: {
    marginTop: 8,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
  },
  modalTitle: {
    marginBottom: 12,
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 16,
  },
  modalRow: {
    paddingVertical: 12,
  },
  modalRowText: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
});

export default AddListingScreen;
