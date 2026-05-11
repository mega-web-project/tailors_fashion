import { View, Text } from 'react-native';

type PasswordStrengthProps = {
  password: string;
};

function scorePassword(password: string = '') {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

export function PasswordStrength({ password }: PasswordStrengthProps) {
  const score = scorePassword(password);
  const labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['#C23D3D', '#D97B3A', '#C9973A', '#7BAE5A', '#3F9D68'];

  return (
    <View className="gap-2">
      <View className="h-2 flex-row gap-1">
        {Array.from({ length: 5 }).map((_, index) => (
          <View
            key={index}
            className="flex-1 rounded-full"
            style={{
              backgroundColor: index < score ? colors[score - 1] ?? colors[0] : '#E7DDCB',
            }}
          />
        ))}
      </View>
      <Text className="text-xs text-[#6B7280]">
        Strength: <Text className="text-[#111827]">{labels[Math.max(0, score - 1)] ?? labels[0]}</Text>
      </Text>
    </View>
  );
}
