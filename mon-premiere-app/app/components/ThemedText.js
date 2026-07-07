// components/ThemedText.js
import { Text } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export function ThemedText({ style, ...props }) {
  const { colors } = useTheme();
  return (
    <Text
      style={[{ color: colors.text }, style]}
      {...props}
    />
  );
}