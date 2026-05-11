import { Pressable, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type SocialButtonProps = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  tint?: string;
};

export function SocialButton({ label, icon, onPress, tint = '#111827' }: SocialButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-center gap-3 rounded-full border border-[#E7DDCB] bg-[#FFFFFF] px-4 py-4">
      <Ionicons name={icon} size={18} color={tint} />
      <Text className="text-sm font-medium text-[#111827]">{label}</Text>
    </Pressable>
  );
}
