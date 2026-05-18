import { useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { Button } from '@/src/components/ui/button';
import { MeasurementProfileCard } from '@/src/components/customer/MeasurementProfileCard';
import { useCustomerStore } from '@/src/store/customerStore';
import { useAuthStore } from '@/src/stores/auth-store';
import { saveMeasurementProfile } from '@/src/services/firestore.service';

const emptyForm = {
  id: '',
  label: '',
  bust: '',
  waist: '',
  hips: '',
  inseam: '',
  shoulder: '',
  height: '',
  weight: '',
  notes: '',
};

export function MeasurementsScreen() {
  const router = useRouter();
  const profiles = useCustomerStore((state) => state.measurementProfiles);
  const setMeasurementProfiles = useCustomerStore((state) => state.setMeasurementProfiles);
  const setSelectedProfile = useCustomerStore((state) => state.setSelectedProfile);
  const userId = useAuthStore((state) => state.firebaseUid ?? state.profile?.uid);
  const [visible, setVisible] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const openNew = () => {
    setForm({ ...emptyForm, id: `measure_${Date.now()}` });
    setVisible(true);
  };

  const openEdit = (profile) => {
    setForm({
      id: profile.id,
      label: profile.label,
      bust: String(profile.bust ?? ''),
      waist: String(profile.waist ?? ''),
      hips: String(profile.hips ?? ''),
      inseam: String(profile.inseam ?? ''),
      shoulder: String(profile.shoulder ?? ''),
      height: String(profile.height ?? ''),
      weight: '',
      notes: profile.notes || '',
    });
    setVisible(true);
  };

  const saveProfile = () => {
    const nextProfile = {
      id: form.id,
      label: form.label,
      bust: Number(form.bust),
      waist: Number(form.waist),
      hips: Number(form.hips),
      inseam: Number(form.inseam),
      shoulder: Number(form.shoulder),
      height: Number(form.height),
      weight: form.weight ? Number(form.weight) : undefined,
      notes: form.notes,
    };

    const nextProfiles = profiles.some((profile) => profile.id === form.id)
      ? profiles.map((profile) => (profile.id === form.id ? { ...profile, ...nextProfile } : profile))
      : [...profiles, nextProfile];

    if (userId) {
      void saveMeasurementProfile(userId, {
        id: nextProfile.id,
        label: nextProfile.label,
        bust: nextProfile.bust,
        waist: nextProfile.waist,
        hips: nextProfile.hips,
        inseam: nextProfile.inseam,
        shoulder: nextProfile.shoulder,
        height: nextProfile.height,
        weight: nextProfile.weight,
        notes: nextProfile.notes,
        privacyMode: 'private',
        updatedAt: new Date().toISOString(),
      });
    }

    setMeasurementProfiles(nextProfiles);
    setSelectedProfile(nextProfile);
    setVisible(false);
  };

  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={18} color={Colors.ink} />
        </Pressable>
        <Text style={styles.title}>My measurements</Text>
        <Pressable onPress={openNew}>
          <Text style={styles.addButton}>Add new profile</Text>
        </Pressable>
      </View>

      <FlatList
        data={profiles}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <MeasurementProfileCard
            profile={item}
            onPress={() => setSelectedProfile(item)}
            onEdit={() => openEdit(item)}
          />
        )}
      />

      <Modal visible={visible} animationType="slide" transparent onRequestClose={() => setVisible(false)}>
        <Pressable style={styles.sheetOverlay} onPress={() => setVisible(false)} />
        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetContent}>
            <Text style={styles.sheetTitle}>Add / Edit measurement profile</Text>
            <InputField label="Profile label" value={form.label} onChangeText={(label) => setForm((prev) => ({ ...prev, label }))} />

            <View style={styles.grid}>
              {[
                ['Bust (cm)', 'bust'],
                ['Waist (cm)', 'waist'],
                ['Hips (cm)', 'hips'],
                ['Inseam (cm)', 'inseam'],
                ['Shoulder (cm)', 'shoulder'],
                ['Height (cm)', 'height'],
                ['Weight (kg)', 'weight'],
              ].map(([label, key]) => (
                <InputField
                  key={key}
                  label={label}
                  value={form[key]}
                  keyboardType="numeric"
                  onChangeText={(value) => setForm((prev) => ({ ...prev, [key]: value }))}
                  half
                />
              ))}
            </View>

            <InputField
              label="Notes"
              value={form.notes}
              onChangeText={(notes) => setForm((prev) => ({ ...prev, notes }))}
              multiline
              numberOfLines={4}
              style={styles.notesInput}
            />

            <View style={styles.sheetButton}>
              <Button label="Save measurements" onPress={saveProfile} />
            </View>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function InputField({ label, value, onChangeText, half = false, style, multiline = false, ...props }) {
  return (
    <View style={[styles.inputWrap, half ? styles.inputHalf : null]}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        placeholderTextColor={Colors.muted}
        style={[styles.input, multiline ? styles.multiline : null, style]}
        {...props}
      />
    </View>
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
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 18,
    flex: 1,
    marginLeft: 12,
  },
  addButton: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  sheetOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  sheet: {
    marginTop: 'auto',
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    minHeight: '90%',
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.creamDark,
    alignSelf: 'center',
    marginTop: 8,
  },
  sheetContent: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },
  sheetTitle: {
    marginTop: 10,
    marginBottom: 16,
    color: Colors.ink,
    fontFamily: Typography.display,
    fontSize: 20,
  },
  inputWrap: {
    marginBottom: 10,
  },
  inputHalf: {
    width: '48.5%',
  },
  inputLabel: {
    color: Colors.muted,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    borderRadius: 12,
    height: 48,
    paddingHorizontal: 14,
    color: Colors.ink,
    fontFamily: Typography.body,
    fontSize: 14,
  },
  multiline: {
    height: 110,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  notesInput: {
    height: 120,
  },
  sheetButton: {
    marginTop: 8,
  },
});

export default MeasurementsScreen;
