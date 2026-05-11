import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';

import { Colors } from '@/src/theme/colors';
import { Typography } from '@/src/theme/typography';
import { MeasurementProfileCard } from '@/src/components/customer/MeasurementProfileCard';
import { useCustomerStore } from '@/src/store/customerStore';
import { useAuthContext } from '@/src/contexts/auth-context';

const sections = [
  {
    title: 'Shopping',
    items: [
      { icon: 'heart-outline', label: 'Saved dresses', route: '/wishlist' },
      { icon: 'star-outline', label: 'My reviews', route: '/reviews' },
    ],
  },
  {
    title: 'Account',
    items: [
      { icon: 'man-outline', label: 'Measurements', route: '/measurements' },
      { icon: 'chatbubble-outline', label: 'Messages', route: '/messages' },
      { icon: 'notifications-outline', label: 'Notifications', route: '/notifications' },
      { icon: 'lock-closed-outline', label: 'Privacy & security', route: '/privacy' },
    ],
  },
  {
    title: 'Support',
    items: [
      { icon: 'help-circle-outline', label: 'Help center', route: '/help-center' },
      { icon: 'information-circle-outline', label: 'About StitchMarket', route: '/about' },
    ],
  },
];

export function ProfileScreen() {
  const router = useRouter();
  const { signOutUser } = useAuthContext();
  const customerName = useCustomerStore((state) => state.customerName);
  const profiles = useCustomerStore((state) => state.measurementProfiles);
  const firstProfile = profiles[0];
  const [avatarUri, setAvatarUri] = useState(null);

  const pickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          await signOutUser();
          router.replace('/login');
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.scaffold}>
      <View style={styles.hero}>
        <View style={styles.avatarWrap}>
          <View style={styles.avatar}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>
                {customerName
                  .split(' ')
                  .map((word) => word[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </Text>
            )}
          </View>
          <Pressable onPress={pickAvatar} style={styles.cameraButton}>
            <Ionicons name="camera" size={10} color={Colors.white} />
          </Pressable>
        </View>
        <Text style={styles.name}>{customerName}</Text>
        <Text style={styles.location}>Lagos, Nigeria</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.previewCard}>
          <View style={styles.previewHeader}>
            <Text style={styles.previewTitle}>My measurements</Text>
            <Pressable onPress={() => router.push('/measurements')}>
              <Text style={styles.manage}>Manage</Text>
            </Pressable>
          </View>
          <MeasurementProfileCard profile={firstProfile} onPress={() => router.push('/measurements')} />
        </View>

        {sections.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            {section.items.map((item) => (
              <MenuItem key={item.label} label={item.label} icon={item.icon} onPress={() => router.push(item.route)} />
            ))}
          </View>
        ))}

        <View style={styles.signOutWrap}>
          <Pressable onPress={handleSignOut} style={styles.signOutButton}>
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function MenuItem({ icon, label, onPress }) {
  return (
    <Pressable onPress={onPress} style={styles.menuItem}>
      <View style={styles.menuIconBox}>
        <Ionicons name={icon} size={16} color={Colors.gold} />
      </View>
      <Text style={styles.menuLabel}>{label}</Text>
      <Text style={styles.menuChevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scaffold: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  hero: {
    backgroundColor: Colors.heroDark,
    paddingTop: 20,
    paddingBottom: 28,
    alignItems: 'center',
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 34,
    backgroundColor: Colors.gold,
  },
  avatarText: {
    color: Colors.white,
    fontFamily: Typography.bodyMedium,
    fontSize: 22,
  },
  cameraButton: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    marginTop: 10,
    color: Colors.white,
    fontFamily: Typography.display,
    fontSize: 18,
  },
  location: {
    marginTop: 3,
    color: 'rgba(255,255,255,0.55)',
    fontFamily: Typography.body,
    fontSize: 12,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  previewCard: {
    marginTop: 16,
    backgroundColor: Colors.goldPale,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  previewTitle: {
    color: Colors.ink,
    fontFamily: Typography.bodyMedium,
    fontSize: 13,
  },
  manage: {
    color: Colors.gold,
    fontFamily: Typography.bodyMedium,
    fontSize: 12,
  },
  section: {
    marginTop: 16,
  },
  sectionTitle: {
    marginBottom: 8,
    color: Colors.muted,
    fontFamily: Typography.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  menuItem: {
    backgroundColor: Colors.white,
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: Colors.goldBorder,
    paddingVertical: 12,
    paddingHorizontal: 13,
    marginBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.goldPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    flex: 1,
    color: Colors.ink,
    fontFamily: Typography.body,
    fontSize: 14,
  },
  menuChevron: {
    color: Colors.muted,
    fontSize: 16,
  },
  signOutWrap: {
    marginTop: 8,
    marginBottom: 32,
  },
  signOutButton: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.goldBorder,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  signOutText: {
    color: Colors.inkSoft,
    fontFamily: Typography.bodyMedium,
    fontSize: 14,
  },
});

export default ProfileScreen;
