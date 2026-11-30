import { StyleSheet } from 'react-native';
import { colors } from './colors';

export const shared = StyleSheet.create({
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: colors.text,
  },
  amount: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
  },
  muted: {
    fontSize: 14,
    color: colors.muted,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  error: {
    fontSize: 14,
    color: colors.danger,
  },
  credit: {
    color: colors.success,
    fontWeight: '600',
  },
  debit: {
    color: colors.danger,
    fontWeight: '600',
  },
});