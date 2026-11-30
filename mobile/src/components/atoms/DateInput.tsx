import { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';

import { Button } from './Button';
import { colors } from '../../theme/colors';
import {
  dateInputValue,
  parseLocalDate,
} from '../../utils/dates';

interface DateInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  clearable?: boolean;
  defaultDate?: Date;
  minimumDate?: Date;
  maximumDate?: Date;
}

export function DateInput({
  label,
  value,
  onChange,
  disabled = false,
  clearable = false,
  defaultDate,
  minimumDate,
  maximumDate,
}: DateInputProps) {
  const [showPicker, setShowPicker] = useState(false);
  const [draft, setDraft] = useState(new Date());

  function openPicker() {
    let selected = value
      ? parseLocalDate(value)
      : defaultDate ?? new Date();

    if (minimumDate && selected < minimumDate) {
      selected = minimumDate;
    }

    if (maximumDate && selected > maximumDate) {
      selected = maximumDate;
    }

    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: selected,
        mode: 'date',
        minimumDate,
        maximumDate,
        onValueChange: (_, date) => {
          onChange(dateInputValue(date));
        },
      });

      return;
    }

    setDraft(selected);
    setShowPicker(true);
  }

  function confirmDate() {
    onChange(dateInputValue(draft));
    setShowPicker(false);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled}
        onPress={openPicker}
        style={[
          styles.input,
          disabled && styles.disabled,
        ]}
      >
        <Text
          style={[
            styles.value,
            !value && styles.placeholder,
          ]}
        >
          {value || 'Seleccionar fecha'}
        </Text>

        <Text style={styles.placeholder}>▾</Text>
      </Pressable>

      {clearable && !!value && !disabled && (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setShowPicker(false);
            onChange('');
          }}
        >
          <Text style={styles.clear}>Quitar fecha</Text>
        </Pressable>
      )}

      {Platform.OS === 'ios' && showPicker && !disabled && (
        <View style={styles.picker}>
          <DateTimePicker
            value={draft}
            mode="date"
            display="spinner"
            themeVariant="light"
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            onValueChange={(_, date) => setDraft(date)}
          />

          <Button
            title="Confirmar fecha"
            onPress={confirmDate}
          />

          <Button
            title="Cancelar"
            variant="secondary"
            onPress={() => setShowPicker(false)}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 7,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  value: {
    color: colors.text,
    fontSize: 16,
  },
  placeholder: {
    color: colors.muted,
  },
  picker: {
    gap: 8,
  },
  clear: {
    color: colors.primary,
    fontSize: 13,
  },
  disabled: {
    opacity: 0.65,
  },
});
