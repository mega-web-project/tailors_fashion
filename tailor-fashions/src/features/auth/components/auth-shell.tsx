import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export function AuthShell({
  title,
  subtitle,
  variant = 'login',
  children,
}: {
  title: string;
  subtitle: string;
  variant?: 'login' | 'signup';
  children: React.ReactNode;
}) {
  const isLogin = variant === 'login';

  return (
    <View className="flex-1 bg-[#FBF7EF]">
      {isLogin ? (
        <LinearGradient colors={['#2A1E0A', '#1A3028']} className="px-5 pb-10 pt-16">
          <View className="gap-4">
            <Text className="text-xs uppercase tracking-[0.32em] text-[#F9F0DC]">Tailor Fashions</Text>
            <Text className="max-w-[320px] text-4xl font-semibold leading-tight text-[#FBF7EF]">
              {title}
            </Text>
            <Text className="max-w-[330px] text-sm leading-6 text-[#F0E8D6]">{subtitle}</Text>
          </View>
        </LinearGradient>
      ) : (
        <View className="px-5 pb-8 pt-16">
          <View className="gap-4">
            <Text className="text-xs uppercase tracking-[0.32em] text-[#C9973A]">Tailor Fashions</Text>
            <Text className="max-w-[320px] text-4xl font-semibold leading-tight text-[#111827]">
              {title}
            </Text>
            <Text className="max-w-[330px] text-sm leading-6 text-[#6B7280]">{subtitle}</Text>
          </View>
        </View>
      )}
      <View className={`flex-1 ${isLogin ? 'bg-[#FBF7EF]' : 'bg-[#FBF7EF]'} px-5 pb-8 pt-6`}>
        {children}
      </View>
    </View>
  );
}
