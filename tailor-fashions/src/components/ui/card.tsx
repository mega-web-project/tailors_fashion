import { View, type ViewProps } from 'react-native';

type CardProps = ViewProps & {
  elevated?: boolean;
  glass?: boolean;
};

export function Card({ elevated = true, glass = true, style, children, ...props }: CardProps) {
  return (
    <View
      {...props}
      className="overflow-hidden rounded-[28px]"
      style={[
        {
          borderWidth: 1,
          borderColor: 'rgba(20,20,20,0.08)',
          backgroundColor: glass ? '#161616' : '#161616',
          shadowColor: '#000',
          shadowOpacity: elevated ? 0.16 : 0,
          shadowRadius: elevated ? 18 : 0,
          shadowOffset: { width: 0, height: 10 },
        },
        style,
      ]}>
      {children}
    </View>
  );
}
