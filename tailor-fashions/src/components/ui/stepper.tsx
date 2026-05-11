import { View, Text } from 'react-native';

type StepperProps = {
  current: number;
  total: number;
  label?: string;
};

export function Stepper({ current, total, label }: StepperProps) {
  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-xs uppercase tracking-[0.28em] text-[#C9973A]">
          {label ?? 'Onboarding'}
        </Text>
        <Text className="text-xs text-[#6B7280]">
          {current}/{total}
        </Text>
      </View>
      <View className="h-2 flex-row gap-2">
        {Array.from({ length: total }).map((_, index) => (
          <View
            key={index}
            className={`flex-1 rounded-full ${index < current ? 'bg-[#C9973A]' : 'bg-[#F0E8D6]'}`}
          />
        ))}
      </View>
    </View>
  );
}
