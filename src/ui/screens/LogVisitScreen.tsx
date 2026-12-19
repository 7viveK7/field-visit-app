import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RootStackParamList } from '../../navigation/AppNavigator';
import { useVisits } from '../hooks/useVisits';

type Props = NativeStackScreenProps<RootStackParamList, 'LogVisit'>;

export function LogVisitScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { logVisit } = useVisits();
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSave = customerName.trim().length > 0 && !saving;

  async function onSave() {
    if (!canSave) {
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await logVisit(customerName, notes);
      navigation.goBack();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save this visit.');
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.form}>
        <Text style={styles.label}>Customer</Text>
        <TextInput
          value={customerName}
          onChangeText={setCustomerName}
          placeholder="Store or contact name"
          placeholderTextColor="#8A837A"
          autoCapitalize="words"
          style={styles.input}
        />
        <Text style={styles.label}>Notes</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="What happened on the visit"
          placeholderTextColor="#8A837A"
          multiline
          textAlignVertical="top"
          style={[styles.input, styles.notes]}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Text style={styles.hint}>Saved on this phone first, then uploaded when you are online.</Text>
      </View>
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4F1EA',
  },
  form: {
    flex: 1,
    padding: 16,
    gap: 8,
  },
  label: {
    marginTop: 8,
    color: '#1C1915',
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1C1915',
  },
  notes: {
    minHeight: 140,
  },
  hint: {
    marginTop: 8,
    color: '#6B645C',
    fontSize: 13,
    lineHeight: 18,
  },
  error: {
    color: '#9B2C2C',
    fontSize: 14,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  button: {
    backgroundColor: '#1F6B4A',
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
