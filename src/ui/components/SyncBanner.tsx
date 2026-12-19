import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { SyncState } from '../hooks/syncState';

type Props = { state: SyncState; pending: number; retry: () => void };

function visits(count: number) {
  return count === 1 ? 'visit' : 'visits';
}

export function SyncBanner({ state, pending, retry }: Props) {
  if (state.kind === 'idle' || state.kind === 'checking') return null;

  if (state.kind === 'offline') {
    return (
      <View style={[styles.banner, styles.offline]}>
        <Text style={styles.title}>⚠ You’re offline</Text>
        <Text>Visits are saved on this device.</Text>
      </View>
    );
  }

  if (state.kind === 'success') {
    return (
      <View style={[styles.banner, styles.success]} accessibilityLiveRegion="polite">
        <Text style={styles.title}>
          ✓ {state.succeeded === 1 ? '1 visit' : `All ${state.succeeded} visits`} synced
        </Text>
      </View>
    );
  }

  if (state.kind === 'error' || state.kind === 'partial') {
    return (
      <View style={[styles.banner, styles.failure, styles.row]} accessibilityLiveRegion="polite">
        <Text style={[styles.title, styles.message]}>
          {state.kind === 'partial'
            ? `${state.succeeded} ${visits(state.succeeded)} synced. ${state.failed} failed.`
            : `Couldn't sync ${state.failed} ${visits(state.failed)}.`}
        </Text>
        <Pressable accessibilityRole="button" style={styles.retry} onPress={retry}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  const syncing = state.kind === 'syncing' && (pending > 0 || state.id !== null);
  return (
    <View style={[styles.banner, styles.connected, styles.row]}>
      <View style={styles.message}>
        {(state.kind === 'reconnected' || (state.kind === 'syncing' && state.reconnected)) && (
          <Text style={styles.title}>● Back online</Text>
        )}
        {syncing && (
          <Text>{pending ? `Syncing ${pending} pending ${visits(pending)}…` : 'Syncing…'}</Text>
        )}
      </View>
      {syncing && <ActivityIndicator color="#1D4ED8" />}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { padding: 14, borderRadius: 12, gap: 4 },
  offline: { backgroundColor: '#FEF3C7' },
  connected: { backgroundColor: '#DBEAFE' },
  success: { backgroundColor: '#DCFCE7' },
  failure: { backgroundColor: '#FEE2E2' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontWeight: '600', color: '#0F172A', lineHeight: 21 },
  message: { flex: 1, gap: 4 },
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  retryText: { fontWeight: '700', color: '#991B1B' },
});
