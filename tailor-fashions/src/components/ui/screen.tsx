import { ScrollView, View, type ScrollViewProps, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type ScreenProps = {
  scroll?: boolean;
  padded?: boolean;
  children: React.ReactNode;
} & Omit<ScrollViewProps, 'children'> &
  Omit<ViewProps, 'children'>;

export function Screen({ scroll = true, padded = true, children, style, ...props }: ScreenProps) {
  const { contentContainerStyle, ...rest } = props as ScrollViewProps & ViewProps;

  return (
    <View className="flex-1 bg-[#09090d]">
      <SafeAreaView className="flex-1">
        {scroll ? (
          <ScrollView
            {...(rest as ScrollViewProps)}
            style={[{ flex: 1 }, style]}
            contentContainerStyle={[
              {
                flexGrow: 1,
                paddingHorizontal: padded ? 20 : 0,
                paddingVertical: 16,
              },
              contentContainerStyle,
            ]}>
            {children}
          </ScrollView>
        ) : (
          <View {...(rest as ViewProps)} style={[{ flex: 1, paddingHorizontal: padded ? 20 : 0 }, style]}>
            {children}
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}
