import { forwardRef } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';

type InputProps = TextInputProps & {
  label?: string;
  error?: string;
  hint?: string;
};

export const Input = forwardRef<TextInput, InputProps>(({ label, error, hint, style, ...props }, ref) => {
  return (
    <View className="gap-2">
      {label ? <Text className="text-sm font-medium tracking-[0.12em] text-[#6B4F3B]">{label}</Text> : null}
      <TextInput
        ref={ref}
        {...props}
        placeholderTextColor="#9CA3AF"
        className="min-h-[54px] rounded-2xl border border-[#E7DDCB] bg-[#FFFFFF] px-4 text-base text-[#111827]"
        style={[{ textAlignVertical: 'center' }, style]}
      />
      {error ? <Text className="text-sm text-[#C23D3D]">{error}</Text> : null}
      {!error && hint ? <Text className="text-xs text-[#6B7280]">{hint}</Text> : null}
    </View>
  );
});

Input.displayName = 'Input';
