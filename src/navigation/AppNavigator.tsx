import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { LogVisitScreen } from '../ui/screens/LogVisitScreen';
import { TodayVisitsScreen } from '../ui/screens/TodayVisitsScreen';

export type RootStackParamList = {
  Today: undefined;
  LogVisit: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#1F6B4A' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '600' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: '#F4F1EA' },
        }}
      >
        <Stack.Screen name="Today" component={TodayVisitsScreen} options={{ title: 'Today' }} />
        <Stack.Screen name="LogVisit" component={LogVisitScreen} options={{ title: 'Log visit' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
