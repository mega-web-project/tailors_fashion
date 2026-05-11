import { Image, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Card } from '@/src/components/ui/card';
import type { ProductListing } from '@/src/types/domain';

type ProductCardProps = {
  product: ProductListing;
  onPress: () => void;
  onAddToCart?: () => void;
  compact?: boolean;
};

export function ProductCard({ product, onPress, onAddToCart, compact = false }: ProductCardProps) {
  return (
    <Pressable onPress={onPress}>
      <Card style={{ overflow: 'hidden', width: compact ? 220 : '100%' }}>
        <Image source={{ uri: product.images[0] }} style={{ height: compact ? 140 : 180, width: '100%' }} />
        <View className="gap-3 p-4">
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Text className="text-[15px] font-semibold text-[#f4f1ec]" numberOfLines={2}>
                {product.title}
              </Text>
              <Text className="mt-1 text-[10px] uppercase tracking-[0.24em] text-[#a79f95]">
                {product.category} · {product.type}
              </Text>
            </View>
            <View className="flex-row items-center gap-1">
              <Ionicons name="star" size={13} color="#d6a55a" />
              <Text className="text-[11px] text-[#f4f1ec]">{product.rating.toFixed(1)}</Text>
            </View>
          </View>
          <Text className="text-[12px] leading-5 text-[#b8b3aa]" numberOfLines={2}>
            {product.description}
          </Text>
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-semibold text-[#f4f1ec]">
              {product.currency} {product.price}
            </Text>
            {onAddToCart ? (
              <Pressable
                onPress={(event) => {
                  event.stopPropagation();
                  onAddToCart();
                }}
                className="flex-row items-center gap-2 rounded-full bg-[#d6a55a] px-3 py-2">
                <Ionicons name="bag-add-outline" size={15} color="#1a1208" />
                <Text className="text-[12px] font-semibold text-[#1a1208]">Add</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </Card>
    </Pressable>
  );
}
