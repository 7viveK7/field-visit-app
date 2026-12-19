import { StyleSheet, Text, View } from 'react-native';
import type { Visit } from '../../domain/visit';

const statuses = {
  synced: { label: 'Synced', color: '#15803D' },
  pending: { label: 'Pending', color: '#B45309' },
  failed: { label: 'Failed — will retry', color: '#DC2626' },
};
const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

export function VisitCard({ visit }: { visit: Visit }) {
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
        <Text style={{ color: status.color, fontWeight: '600' }}>{status.label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
