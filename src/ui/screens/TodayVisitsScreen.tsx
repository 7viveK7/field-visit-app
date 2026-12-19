import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SyncBanner } from '../components/SyncBanner';
import { VisitCard } from '../components/VisitCard';
import { useVisits } from '../hooks/useVisits';

export function TodayVisitsScreen() {
  const { today, visits, pendingCount, loading, banner, retry, error, refresh } = useVisits();
  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.screen}>
      <View style={styles.summary}>
        <Text style={styles.date}>
          {today.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
        </Text>
        <SyncBanner state={banner} pending={pendingCount} retry={retry} />
        {error && banner.kind !== 'offline' ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
      </View>
      <FlatList
        data={visits}
        keyExtractor={(visit) => visit.id}
        renderItem={({ item }) => (
          <VisitCard visit={item} syncing={banner.kind === 'syncing' && banner.id === item.id} />
        )}
        contentContainerStyle={styles.list}
        refreshing={loading}
        onRefresh={refresh}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color="#166534" />
          ) : error ? undefined : (
            <View style={styles.empty}>
              <Text style={styles.title}>No visits today</Text>
              <Text style={styles.secondary}>Log your first visit, even when offline.</Text>
            </View>
          )
        }
      />
      <Pressable
        accessibilityRole="button"
        style={styles.button}
        onPress={() => router.navigate('/log-visit')}
      >
        <Text style={styles.label}>＋ Log visit</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  summary: { padding: 20, gap: 12 },
  date: { color: '#0F172A', fontSize: 24, fontWeight: '700' },
  secondary: { color: '#64748B', textAlign: 'center' },
  error: { color: '#DC2626' },
  list: { flexGrow: 1, gap: 12, paddingHorizontal: 16, paddingBottom: 12 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  title: { fontSize: 20, fontWeight: '600', color: '#0F172A' },
  button: { backgroundColor: '#166534', margin: 16, padding: 16, borderRadius: 14 },
  label: { color: '#fff', fontSize: 16, fontWeight: '600', textAlign: 'center' },
});
