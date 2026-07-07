// components/ThemedView.js
import { View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export function ThemedView({ style, ...props }) {
  const { colors } = useTheme();
  return (
    <View
      style={[{ backgroundColor: colors.background }, style]}
      {...props}
    />
  );
}