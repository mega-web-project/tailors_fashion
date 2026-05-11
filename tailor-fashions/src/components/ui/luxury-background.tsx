import { View } from 'react-native';

export function LuxuryBackdrop() {
  return (
    <View pointerEvents="none" className="absolute inset-0">
      <View className="absolute left-0 top-0 h-24 w-full bg-[#2A1E0A]/20" />
      <View className="absolute right-0 top-24 h-36 w-56 rounded-l-[32px] bg-[#D4A373]/12" />
      <View className="absolute bottom-10 left-0 h-28 w-48 rounded-r-[32px] bg-[#1A3028]/14" />
    </View>
  );
}
