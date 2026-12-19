import { Stack } from 'expo-router';

export function AppNavigator() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#166534' },
        headerTintColor: '#fff',
        headerShadowVisible: false,
        contentStyle: { backgroundColor: '#F8FAFC' },
      }}
    >
      <Stack.Screen name="index" options={{ title: "Today's visits" }} />
      <Stack.Screen name="log-visit" options={{ title: 'Log visit' }} />
    </Stack>
  );
}
