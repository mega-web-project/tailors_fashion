import { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { Button } from '@/src/components/ui/button';
import { MeasurementProfileCard } from '@/src/components/customer/MeasurementProfileCard';
import { useCustomerStore } from '@/src/store/customerStore';
import { useAuthStore } from '@/src/stores/auth-store';
import { createCustomerOrder } from '@/src/services/order.service';

export function OrderFlowScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const authUid = useAuthStore((state) => state.firebaseUid ?? state.profile?.uid);
  const profile = useAuthStore((state) => state.profile);
  const isCustomOrder = (Array.isArray(params.custom) ? params.custom[0] : params.custom) === '1';
  const routeDressId = Array.isArray(params.dressId) ? params.dressId[0] : params.dressId;
  const routeTailorId = Array.isArray(params.tailorId) ? params.tailorId[0] : params.tailorId;
  const routeSize = Array.isArray(params.size) ? params.size[0] : params.size;
  const defaultDress = useCustomerStore((state) => state.dresses[0]);
  const defaultTailor = useCustomerStore((state) => state.featuredTailors[0]);
  const selectedDress = useCustomerStore((state) => state.getDressById(routeDressId));
  const selectedTailor = useCustomerStore((state) => state.getTailorById(routeTailorId));
  const dress = selectedDress || defaultDress;
  const tailor = selectedTailor || defaultTailor;
  const measurementProfiles = useCustomerStore((state) => state.measurementProfiles);
  const selectedMeasurementProfile = useCustomerStore((state) => state.selectedMeasurementProfile) || measurementProfiles[0];

  const [step, setStep] = useState(0);
  const [styleDescription, setStyleDescription] = useState('');
  const [referenceImages, setReferenceImages] = useState([null, null, null]);
  const [selectedPayment, setSelectedPayment] = useState('mobile_money');
  const [loading, setLoading] = useState(false);

  const totalSteps = 3;
  const totalAmount = useMemo(() => {
    return dress?.price ?? 0;
  }, [dress]);
  const orderMeasurementProfile = isCustomOrder || routeSize === 'My measurements' ? selectedMeasurementProfile : null;

  const selectReferenceImage = async (index) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.85,
      });

      if (!result.canceled && result.assets[0]?.uri) {
        const next = [...referenceImages];
        next[index] = result.assets[0].uri;
        setReferenceImages(next);
      }
    } catch (error) {
      Alert.alert('Upload failed', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const continueToNext = async () => {
    if (step === 0) {
      setStep(1);
      return;
    }

    if (step === 1 && isCustomOrder) {
      setStep(2);
      return;
    }

    if (step === 1 && !isCustomOrder) {
      setStep(2);
      return;
    }

    if (step === 2) {
      try {
        setLoading(true);
        if (!authUid) {
          Alert.alert('Missing account', 'Please sign in again before placing an order.');
          return;
        }

        await createCustomerOrder({
          customerId: authUid,
          customerName: profile?.fullName || 'Customer',
          customerPhotoURL: profile?.photoURL ?? null,
          dress,
          tailor,
          size: routeSize || (isCustomOrder ? 'My measurements' : 'M'),
          measurementProfile: orderMeasurementProfile,
          customDescription: styleDescription,
          referenceImages: referenceImages.filter(Boolean),
          paymentMethod: selectedPayment,
          isCustomOrder,
        });

        Alert.alert('Order placed', 'Your order has been sent to the tailor.');
        router.replace('/orders');
      } catch (error) {
        Alert.alert('Order failed', error instanceof Error ? error.message : 'Please try again.');
      } finally {
        setLoading(false);
      }
    }
  };

  const ctaLabel = step === 2 ? (loading ? 'Placing order...' : 'Place order') : 'Continue to payment →';

  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={18} color={Colors.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>Place your order</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <StepProgressBar currentStep={step + 1} totalSteps={totalSteps} />

        {step === 0 ? (
          <View style={styles.section}>
            <View style={styles.summaryCard}>
              <View style={styles.summaryAccent} />
              <View style={styles.summaryRow}>
                <Image source={{ uri: dress?.photos?.[0] }} style={styles.summaryThumb} />
                <View style={styles.summaryBody}>
                  <Text style={styles.summaryTitle}>{dress?.title || 'Dress order'}</Text>
                  <Text style={styles.summaryPrice}>
                    GHS {Number(dress?.price ?? 0).toLocaleString('en-GH', { minimumFractionDigits: 2 })}
                  </Text>
                  <Text style={styles.summaryMeta}>
                    {selectedMeasurementProfile?.label || routeSize || 'M'} • {tailor.shopName}
                  </Text>
                </View>
              </View>
            </View>

            <Text style={styles.note}>
              Expected delivery: 7–14 days from order confirmation
            </Text>

            {isCustomOrder ? (
              <View style={styles.measureBlock}>
                <MeasurementProfileCard profile={selectedMeasurementProfile} onPress={() => router.push('/measurements')} />
                <Pressable onPress={() => router.push('/measurements')}>
                  <Text style={styles.link}>Use a different profile</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.measureBlock}>
                <Text style={styles.standardLabel}>Using size {params.size || 'M'}</Text>
                <Pressable onPress={() => router.push('/measurements')}>
                  <Text style={styles.link}>Edit measurements</Text>
                </Pressable>
              </View>
            )}
          </View>
        ) : null}

        {step === 1 && isCustomOrder ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Describe your style</Text>
            <TextInput
              value={styleDescription}
              onChangeText={setStyleDescription}
              multiline
              numberOfLines={5}
              placeholder="e.g. I want a fitted Ankara dress with puff sleeves, midi length, and a V-neck…"
              placeholderTextColor={Colors.muted}
              style={styles.multiline}
            />

            <Text style={styles.sectionTitle}>Upload reference images</Text>
            <View style={styles.referenceRow}>
              {referenceImages.map((image, index) => (
                <Pressable key={index} onPress={() => selectReferenceImage(index)} style={styles.referenceSlot}>
                  {image ? (
                    <Image source={{ uri: image }} style={styles.referenceImage} />
                  ) : (
                    <Ionicons name="add" size={18} color={Colors.gold} />
                  )}
                </Pressable>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Delivery deadline</Text>
            <Pressable onPress={() => Alert.alert('Date picker', 'Wire a native date picker here next.')} style={styles.dateTrigger}>
              <Text style={styles.dateTriggerText}>When do you need this by?</Text>
            </Pressable>
          </View>
        ) : null}

        {step === 1 && !isCustomOrder ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Delivery note</Text>
            <View style={styles.infoBox}>
              <Ionicons name="lock-closed" size={14} color={Colors.muted} />
              <Text style={styles.infoText}>Secure escrow payment is applied automatically.</Text>
            </View>
          </View>
        ) : null}

        {step === 2 ? (
          <View style={styles.section}>
            <View style={styles.summaryCard}>
              <View style={styles.summaryAccent} />
              <Text style={styles.summaryTitle}>{dress?.title || 'Dress order'}</Text>
              <Text style={styles.summaryPrice}>
                GHS {Number(dress?.price ?? 0).toLocaleString('en-GH', { minimumFractionDigits: 2 })}
              </Text>
              {isCustomOrder ? (
                <View style={styles.smallBadge}>
                  <Text style={styles.smallBadgeText}>Custom order</Text>
                </View>
              ) : null}
              <View style={styles.infoBox}>
                <Ionicons name="lock-closed" size={14} color={Colors.muted} />
                <Text style={styles.infoText}>Secure escrow payment</Text>
              </View>
            </View>

            <Text style={styles.sectionLabel}>PAY WITH</Text>
            <View style={styles.paymentList}>
              <PaymentOption
                selected={selectedPayment === 'mobile_money'}
                icon="phone-portrait-outline"
                title="Mobile Money"
                subtitle="MTN / Vodafone / AirtelTigo"
                onPress={() => setSelectedPayment('mobile_money')}
              />
              <PaymentOption
                selected={selectedPayment === 'card'}
                icon="card-outline"
                title="Debit / Credit card"
                subtitle="Visa, Mastercard"
                onPress={() => setSelectedPayment('card')}
              />
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalAmount}>
                GHS {totalAmount.toLocaleString('en-GH', { minimumFractionDigits: 2 })}
              </Text>
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
            <Button
          label={step === 2 ? ctaLabel : 'Continue to payment →'}
          loading={loading}
          onPress={continueToNext}
        />
      </View>
    </SafeAreaView>
  );
}

function StepProgressBar({ currentStep, totalSteps }) {
  return (
    <View style={styles.progressWrap}>
      <View style={styles.progressRow}>
        <Text style={styles.progressText}>Step {currentStep} of {totalSteps}</Text>
      </View>
      <View style={styles.progressTrack}>
        {Array.from({ length: totalSteps }).map((_, index) => (
          <View
            key={index}
            style={[styles.progressSegment, index < currentStep ? styles.progressSegmentActive : null]}
          />
        ))}
      </View>
    </View>
  );
}

function PaymentOption({ selected, icon, title, subtitle, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.paymentCard, selected ? styles.paymentCardActive : null]}>
      <View style={styles.paymentIcon}>
        <Ionicons name={icon} size={18} color={Colors.gold} />
      </View>
      <View style={styles.paymentBody}>
        <Text style={styles.paymentTitle}>{title}</Text>
        <Text style={styles.paymentSubtitle}>{subtitle}</Text>
      </View>
      <View style={[styles.radio, selected ? styles.radioActive : null]} />
    </Pressable>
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
    paddingTop: 16,
    paddingBottom: 10,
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
    fontSize: 22,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 130,
  },
  progressWrap: {
    marginTop: 6,
    marginBottom: 16,
  },
  progressRow: {
    marginBottom: 8,
  },
  progressText: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
  },
  progressTrack: {
    flexDirection: 'row',
    gap: 8,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.creamDark,
  },
  progressSegmentActive: {
    backgroundColor: Colors.gold,
  },
  section: {
    gap: 12,
  },
  summaryCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    overflow: 'hidden',
    padding: 12,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  summaryAccent: {
    height: 3,
    borderRadius: 999,
    backgroundColor: Colors.gold,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  summaryThumb: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: Colors.creamDark,
  },
  summaryBody: {
    flex: 1,
  },
  summaryTitle: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  summaryPrice: {
    marginTop: 2,
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
  summaryMeta: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  note: {
    backgroundColor: Colors.goldPale,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 12,
    padding: 10,
  },
  measureBlock: {
    gap: 8,
  },
  link: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
  },
  standardLabel: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  sectionTitle: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  multiline: {
    minHeight: 120,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    backgroundColor: Colors.white,
    color: Colors.ink,
    fontFamily: Typography.body,
    fontSize: 13,
    paddingHorizontal: 14,
    paddingVertical: 12,
    textAlignVertical: 'top',
  },
  referenceRow: {
    flexDirection: 'row',
    gap: 10,
  },
  referenceSlot: {
    width: 58,
    height: 58,
    borderRadius: 8,
    backgroundColor: Colors.creamDark,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  referenceImage: {
    width: '100%',
    height: '100%',
  },
  dateTrigger: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    backgroundColor: Colors.white,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  dateTriggerText: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  infoBox: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: Colors.goldPale,
    borderRadius: 8,
    padding: 10,
  },
  infoText: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  smallBadge: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: Colors.goldPale,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  smallBadgeText: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 10,
  },
  sectionLabel: {
    marginTop: 10,
    color: Colors.muted,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.7,
  },
  paymentList: {
    gap: 8,
  },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    backgroundColor: Colors.white,
    padding: 12,
  },
  paymentCardActive: {
    borderColor: Colors.gold,
    backgroundColor: Colors.goldPale,
  },
  paymentIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.goldPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentBody: {
    flex: 1,
  },
  paymentTitle: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  paymentSubtitle: {
    marginTop: 2,
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 11,
  },
  radio: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
  },
  radioActive: {
    borderColor: Colors.gold,
    backgroundColor: Colors.gold,
  },
  totalRow: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    color: Colors.muted,
    fontFamily: Typography.body,
    fontSize: 13,
  },
  totalAmount: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 18,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.cream,
    borderTopWidth: 0.5,
    borderTopColor: Colors.goldBorder,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
});

export default OrderFlowScreen;
