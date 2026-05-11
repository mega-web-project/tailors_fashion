import { ActivityIndicator, Text, View } from 'react-native';

export function LoadingScreen({ message = 'Preparing your atelier...' }: { message?: string }) {
  return (
    <View className="flex-1 items-center justify-center bg-[#09090d] px-6">
      <ActivityIndicator size="large" color="#d6a55a" />
      <Text className="mt-4 text-center text-sm text-[#b8b3aa]">{message}</Text>
    </View>
  );
}
