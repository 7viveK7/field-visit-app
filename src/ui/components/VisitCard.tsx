import { StyleSheet, Text, View } from 'react-native';

import type { Visit } from '../../domain/visit';

type Props = {
  visit: Visit;
};

export function VisitCard({ visit }: Props) {
  const time = new Date(visit.visitedAt).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  const synced = visit.syncStatus === 'synced';

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.customer}>{visit.customerName}</Text>
        <Text style={styles.time}>{time}</Text>
      </View>
      {visit.notes ? <Text style={styles.notes}>{visit.notes}</Text> : null}
      <Text style={[styles.badge, synced ? styles.synced : styles.pending]}>
        {synced ? 'Synced' : 'Waiting to sync'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  customer: {
    flex: 1,
    color: '#1C1915',
    fontSize: 17,
    fontWeight: '600',
  },
  time: {
    color: '#6B645C',
    fontSize: 14,
  },
  notes: {
    color: '#3F3A34',
    fontSize: 15,
    lineHeight: 21,
  },
  badge: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 12,
    fontWeight: '600',
  },
  pending: {
    backgroundColor: '#F8E8CF',
    color: '#8A4B08',
  },
  synced: {
    backgroundColor: '#E3F3EA',
    color: '#1F6B4A',
  },
});
