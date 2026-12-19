import { StatusBar } from 'expo-status-bar';
import { AppNavigator } from './src/navigation/AppNavigator';
import { useVisitStore, VisitsContext } from './src/ui/hooks/useVisits';

export function App() {
  const visits = useVisitStore();
  return (
    <VisitsContext.Provider value={visits}>
      <StatusBar style="light" />
      <AppNavigator />
    </VisitsContext.Provider>
  );
}
