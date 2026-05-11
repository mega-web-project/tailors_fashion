import { Pressable, Text } from 'react-native';

type ToggleChipProps = {
  label: string;
  selected?: boolean;
  onPress: () => void;
};

export function ToggleChip({ label, selected = false, onPress }: ToggleChipProps) {
  return (
    <Pressable
      onPress={onPress}
      className={`rounded-full px-4 py-3 ${selected ? 'bg-[#F9F0DC]' : 'bg-[#FFFFFF]'}`}
      style={{
        borderWidth: 1,
        borderColor: selected ? '#C9973A' : '#E7DDCB',
      }}>
      <Text className={`text-sm font-medium ${selected ? 'text-[#6B4F3B]' : 'text-[#111827]'}`}>
        {label}
      </Text>
    </Pressable>
  );
}
