import { Text, View } from 'react-native';

import { Card } from '@/src/components/ui/card';

type CartSummaryProps = {
  subtotal: number;
  itemCount: number;
};

export function CartSummary({ subtotal, itemCount }: CartSummaryProps) {
  return (
    <Card style={{ padding: 18 }}>
      <View className="gap-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-[#b8b3aa]">Items</Text>
          <Text className="text-sm text-[#f4f1ec]">{itemCount}</Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-[#b8b3aa]">Subtotal</Text>
          <Text className="text-sm text-[#f4f1ec]">${subtotal.toFixed(2)}</Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-[#b8b3aa]">Commission estimate</Text>
          <Text className="text-sm text-[#f4f1ec]">${(subtotal * 0.12).toFixed(2)}</Text>
        </View>
      </View>
    </Card>
  );
}
