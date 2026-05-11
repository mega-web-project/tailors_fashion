import { Text, View } from 'react-native';

type SectionHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: string;
};

export function SectionHeader({ eyebrow, title, description }: SectionHeaderProps) {
  return (
    <View className="gap-2">
      {eyebrow ? <Text className="text-xs uppercase tracking-[0.32em] text-[#C9973A]">{eyebrow}</Text> : null}
      <Text className="text-3xl font-semibold text-[#111827]">{title}</Text>
      {description ? <Text className="text-sm leading-6 text-[#6B7280]">{description}</Text> : null}
    </View>
  );
}
