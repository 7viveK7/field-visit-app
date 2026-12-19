import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  ScrollView,
} from 'react-native';
import { outcomes, type NewVisitInput } from '../../domain/visit';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useVisits } from '../hooks/useVisits';

export function LogVisitScreen() {
  const submitting = useRef(false);
  const [outcome, setOutcome] = useState<NewVisitInput['outcome']>();
  const insets = useSafeAreaInsets();
  const { logVisit } = useVisits();
  const [shopName, setShopName] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSave = shopName.trim().length > 0 && !!outcome && !saving;

  async function onSave() {
    if (!canSave || !outcome || submitting.current) {
      return;
    }

    submitting.current = true;
    setSaving(true);
    setError(null);
    try {
      await logVisit({ shopName, outcome, note: notes });
    } catch {
      submitting.current = false;
      setError('Could not save on this device. Please try again.');
      setSaving(false);
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.form}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Text style={styles.label}>Shop name</Text>
        <TextInput
          value={shopName}
          onChangeText={setShopName}
          accessibilityLabel="Shop name"
          editable={!saving}
          placeholder="Enter shop name"
          placeholderTextColor="#64748B"
          autoCapitalize="words"
          style={styles.input}
        />
        <Text style={styles.label}>Outcome</Text>
        <View style={styles.options}>
          {outcomes.map((value) => (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ checked: outcome === value }}
              disabled={saving}
              onPress={() => setOutcome(value)}
              style={[styles.option, value === outcome && styles.selected]}
            >
              <Text style={styles.choice}>
                {value === outcome ? '✓ ' : ''}
                {value}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.label}>Note (optional)</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="What happened on the visit"
          placeholderTextColor="#64748B"
          accessibilityLabel="Note"
          editable={!saving}
          multiline
          textAlignVertical="top"
          style={[styles.input, styles.notes]}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Text style={styles.hint}>
          Saved on this phone first, then uploaded when you are online.
        </Text>
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSave }}
            disabled={!canSave}
            style={[styles.button, !canSave && styles.buttonDisabled]}
            onPress={() => {
              void onSave();
            }}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonLabel}>Save visit</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  form: {
    flexGrow: 1,
    padding: 16,
    gap: 8,
  },
  label: {
    marginTop: 8,
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '600',
  },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  option: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 50,
    justifyContent: 'center',
    borderRadius: 12,
    padding: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  selected: { backgroundColor: '#DCFCE7', borderColor: '#166534' },
  choice: { textAlign: 'center', color: '#166534', fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#0F172A',
  },
  notes: {
    minHeight: 140,
  },
  hint: {
    marginTop: 8,
    color: '#64748B',
    fontSize: 13,
    lineHeight: 18,
  },
  error: {
    color: '#DC2626',
    fontSize: 14,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 16,
  },
  button: {
    backgroundColor: '#166534',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
