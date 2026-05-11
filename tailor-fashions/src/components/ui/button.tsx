import { ActivityIndicator, Pressable, Text, type PressableProps } from 'react-native';

type ButtonProps = PressableProps & {
  label: string;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost';
};

export function Button({ label, loading, variant = 'primary', style, ...props }: ButtonProps) {
  const background =
    variant === 'primary'
      ? 'bg-[#D4A373]'
      : variant === 'secondary'
        ? 'bg-[#F0E8D6]'
        : 'bg-transparent';

  return (
    <Pressable
      {...props}
      className={`items-center justify-center rounded-full px-5 py-4 ${background}`}
      style={
        [
          {
            borderWidth: variant === 'ghost' ? 1 : 0,
            borderColor: variant === 'ghost' ? '#D4A373' : 'transparent',
          },
          style,
        ] as PressableProps['style']
      }>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? '#1a1208' : '#111827'} />
      ) : (
        <Text
          className={`text-base font-semibold ${
            variant === 'primary' ? 'text-[#1a1208]' : 'text-[#111827]'
          }`}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
