// app/_layout.tsx
import { Stack } from 'expo-router';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';

export default function RootLayout() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
          }}
        >
          {/* Groupes d'écrans */}
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          
          {/* Pages de profil */}
          <Stack.Screen name="profil" options={{ headerShown: false }} />
          <Stack.Screen name="profil/edit" options={{ headerShown: false }} />
          <Stack.Screen name="profil/infos" options={{ headerShown: false }} />
          <Stack.Screen name="profil/parametres" options={{ headerShown: false }} />
          <Stack.Screen name="profil/statistiques" options={{ headerShown: false }} />
          <Stack.Screen name="profil/documents" options={{ headerShown: false }} />
          <Stack.Screen name="profil/aide" options={{ headerShown: false }} />
          
          {/* Pages principales */}
          <Stack.Screen name="home" options={{ headerShown: false }} />
          <Stack.Screen name="parcelles" options={{ headerShown: false }} />
          <Stack.Screen name="activites" options={{ headerShown: false }} />
          <Stack.Screen name="conseil" options={{ headerShown: false }} />
          <Stack.Screen name="explore" options={{ headerShown: false }} />
          <Stack.Screen name="culture" options={{ headerShown: false }} />
          
          {/* Pages d'ajout */}
          <Stack.Screen name="ajoutp" options={{ headerShown: false }} />
          <Stack.Screen name="nouvelleact" options={{ headerShown: false }} />
          <Stack.Screen name="ajouterculture" options={{ headerShown: false }} />
          
          {/* Pages d'authentification */}
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="register" options={{ headerShown: false }} />
          <Stack.Screen name="forgot-password" options={{ headerShown: false }} />
          
          {/* Fallback */}
          <Stack.Screen name="index" options={{ headerShown: false }} />
        </Stack>
      </LanguageProvider>
    </ThemeProvider>
  );
}