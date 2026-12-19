import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Visit } from '../../domain/visit';

const statuses = {
  synced: { label: 'Synced', color: '#15803D' },
  pending: { label: 'Not synced', color: '#B45309' },
  failed: { label: 'Failed', color: '#DC2626' },
};
const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

type Props = {
  visit: Visit;
  syncing: boolean;
  online: boolean;
  retry: (id: string) => void;
};

export function VisitCard({ visit, syncing, online, retry }: Props) {
  const status = statuses[visit.syncStatus];
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.name}>{visit.shopName}</Text>
        <Text style={styles.detail}>{time.format(visit.createdAt)}</Text>
      </View>
      {visit.note ? <Text style={styles.detail}>{visit.note}</Text> : null}
      <View style={styles.row}>
        <Text style={styles.outcome}>{visit.outcome ?? 'Not recorded'}</Text>
        {syncing ? (
          <ActivityIndicator accessibilityLabel="Syncing" color="#166534" />
        ) : (
          <View style={styles.row}>
            <Text style={{ color: status.color, fontWeight: '600' }}>{status.label}</Text>
            {visit.syncStatus === 'failed' && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Retry upload for ${visit.shopName}`}
                disabled={!online}
                onPress={() => retry(visit.id)}
                style={[styles.retry, !online && styles.disabled]}
              >
                <Text style={styles.retryLabel}>Retry</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  retry: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#DCFCE7',
  },
  retryLabel: { color: '#166534', fontWeight: '600' },
  disabled: { opacity: 0.5 },
  card: {
    padding: 18,
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: { fontSize: 18, fontWeight: '700', color: '#0F172A', flexShrink: 1 },
  detail: { color: '#64748B', lineHeight: 21 },
  outcome: {
    fontWeight: '500',
    color: '#0F172A',
    backgroundColor: '#F1F5F9',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
});
