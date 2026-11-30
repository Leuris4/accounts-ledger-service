import {
  formatMoney,
  isValidMoney,
} from '../src/utils/money';

import {
  createDateRange,
  dateInputValue,
  parseLocalDate,
} from '../src/utils/dates';

describe('Money utilities', () => {
  it.each(['100', '100.50', '0.01', '9999999999999999.99'])(
    'accepts valid amount: %s',
    (amount) => {
      expect(isValidMoney(amount)).toBe(true);
    },
  );

  it.each(['0', '-10', '10.123', 'NaN', '1e3', ''])(
    'rejects invalid amount: %s',
    (amount) => {
      expect(isValidMoney(amount)).toBe(false);
    },
  );

  it('allows zero as an initial deposit', () => {
    expect(isValidMoney('0', true)).toBe(true);
  });

  it('formats monetary values with two decimal places', () => {
    expect(formatMoney('12500.5')).toBe('RD$ 12,500.50');
  });

  it('preserves precision for large amounts', () => {
    expect(formatMoney('9999999999999999.99')).toBe(
      'RD$ 9,999,999,999,999,999.99',
    );
  });
});

describe('Date utilities', () => {
  it('formats a local calendar date', () => {
    expect(dateInputValue(new Date(2026, 10, 30))).toBe(
      '2026-11-30',
    );
  });

  it('parses a valid leap-year date', () => {
    expect(
      dateInputValue(parseLocalDate('2024-02-29')),
    ).toBe('2024-02-29');
  });

  it.each(['2026-02-30', '2026-13-01', '30/11/2026'])(
    'rejects invalid date: %s',
    (value) => {
      expect(() => parseLocalDate(value)).toThrow();
    },
  );

  it('includes the complete final day in a date range', () => {
    const range = createDateRange('2026-11-01', '2026-11-30');

    expect(range.fromDate).toBe(
      new Date(2026, 10, 1).toISOString(),
    );

    expect(range.toDate).toBe(
      new Date(2026, 11, 1).toISOString(),
    );
  });

  it('rejects inverted date ranges', () => {
    expect(() =>
      createDateRange('2026-11-30', '2026-11-01'),
    ).toThrow('El rango de fechas no es válido.');
  });

  it('supports a range without an end date', () => {
    const range = createDateRange('2026-11-01', '');

    expect(range.fromDate).toBeDefined();
    expect(range.toDate).toBeUndefined();
  });

  it('supports clearing all date filters', () => {
    expect(createDateRange('', '')).toEqual({
      fromDate: undefined,
      toDate: undefined,
    });
  });
});
