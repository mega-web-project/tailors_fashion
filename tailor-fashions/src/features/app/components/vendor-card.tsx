import { Image, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Card } from '@/src/components/ui/card';
import type { VendorPublicProfile } from '@/src/types/domain';

type VendorCardProps = {
  vendor: VendorPublicProfile;
  onPress: () => void;
  compact?: boolean;
};

export function VendorCard({ vendor, onPress, compact = false }: VendorCardProps) {
  return (
    <Pressable onPress={onPress}>
      <Card style={{ overflow: 'hidden', width: compact ? 250 : '100%' }}>
        <Image source={{ uri: vendor.coverImage ?? undefined }} style={{ height: compact ? 120 : 160, width: '100%' }} />
        <View className="gap-3 p-4">
          <View className="flex-row items-start justify-between">
            <View className="flex-row items-center gap-3">
              <Image
                source={{ uri: vendor.logo ?? undefined }}
                style={{ height: 38, width: 38, borderRadius: 19 }}
              />
              <View className="flex-1">
                <Text className="text-[15px] font-semibold text-[#f4f1ec]" numberOfLines={1}>
                  {vendor.brandName}
                </Text>
                <Text className="text-[10px] uppercase tracking-[0.22em] text-[#a79f95]" numberOfLines={1}>
                  {vendor.location}
                </Text>
              </View>
            </View>
            {vendor.verified ? (
              <View className="rounded-full bg-[#d6a55a]/20 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-[#d6a55a]">Verified</Text>
              </View>
            ) : null}
          </View>
          <Text className="text-[12px] leading-5 text-[#b8b3aa]" numberOfLines={2}>
            {vendor.bio}
          </Text>
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1">
              <Ionicons name="star" size={13} color="#d6a55a" />
              <Text className="text-[12px] text-[#f4f1ec]">
                {vendor.rating.toFixed(1)} ({vendor.reviewCount})
              </Text>
            </View>
            <Text className="text-[12px] text-[#f4f1ec]">From ${vendor.startingPrice}</Text>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}
