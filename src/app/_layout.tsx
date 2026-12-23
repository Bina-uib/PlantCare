import { Stack, router, useSegments } from 'expo-router';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/context/AuthContext';
import { PlantProvider } from '@/context/PlantContext';

function RootNavigator() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const currentRoute = segments[0] as string | undefined;

  useEffect(() => {
    if (loading) return;

    const isPublicRoute =
      currentRoute === 'index' ||
      currentRoute === 'login' ||
      currentRoute === 'register';

    if (!user && !isPublicRoute) {
      router.replace('/');
    }

    if (user && isPublicRoute) {
      router.replace('/dashboard');
    }
  }, [user, loading, currentRoute]);

  if (loading) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="add-plant" />
      <Stack.Screen name="explore" />
      <Stack.Screen name="my-plants" />
      <Stack.Screen name="edit-plant" />
      <Stack.Screen name="settings" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <PlantProvider>
        <RootNavigator />
      </PlantProvider>
    </AuthProvider>
  );
}
