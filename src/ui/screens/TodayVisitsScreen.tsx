import { useCallback } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RootStackParamList } from '../../navigation/AppNavigator';
import { VisitCard } from '../components/VisitCard';
import { useVisits } from '../hooks/useVisits';

type Props = NativeStackScreenProps<RootStackParamList, 'Today'>;

export function TodayVisitsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { visits, pendingCount, loading, syncing, error, refresh, sync } = useVisits();

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const status = error
    ? error
    : pendingCount > 0
      ? `${pendingCount} waiting to sync`
      : 'All visits synced';

  return (
    <View style={styles.screen}>
      <FlatList
        data={visits}
        keyExtractor={(visit) => visit.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={syncing}
            onRefresh={() => {
              void sync();
            }}
            tintColor="#1F6B4A"
          />
        }
        ListHeaderComponent={
          <Text style={[styles.status, error ? styles.statusError : null]}>{status}</Text>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color="#1F6B4A" style={styles.empty} />
          ) : (
            <Text style={styles.empty}>No visits logged today.</Text>
          )
        }
        renderItem={({ item }) => <VisitCard visit={item} />}
      />
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Pressable
          accessibilityRole="button"
          style={styles.button}
          onPress={() => navigation.navigate('LogVisit')}
        >
          <Text style={styles.buttonLabel}>Log a visit</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4F1EA',
  },
  list: {
    padding: 16,
    gap: 12,
    flexGrow: 1,
  },
  status: {
    color: '#6B645C',
    fontSize: 14,
    marginBottom: 4,
  },
  statusError: {
    color: '#9B2C2C',
  },
  empty: {
    marginTop: 48,
    textAlign: 'center',
    color: '#6B645C',
    fontSize: 16,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: '#F4F1EA',
  },
  button: {
    backgroundColor: '#1F6B4A',
    borderRadius: 14,
    alignItems: 'center',
    paddingVertical: 16,
  },
  buttonLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
