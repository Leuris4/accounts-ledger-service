import { BadRequestException } from '@nestjs/common';
import { MAX_MONEY, MoneyDecimal, parseMoney } from './money.util';

describe('Money utilities', () => {
  describe('parseMoney', () => {
    it.each([
      ['100', '100.00'],
      ['100.5', '100.50'],
      ['100.25', '100.25'],
      ['0.01', '0.01'],
      [MAX_MONEY, MAX_MONEY],
    ])('accepts %s and normalizes it to %s', (input, expected) => {
      expect(parseMoney(input).toFixed(2)).toBe(expected);
    });

    it.each([
      '0',
      '0.00',
      '-10.00',
      '100.123',
      'NaN',
      'Infinity',
      '1e3',
      'abc',
      '',
      '10000000000000000.00',
    ])('rejects invalid amount: %s', (input) => {
      expect(() => parseMoney(input)).toThrow(BadRequestException);
    });

    it('allows zero for initial deposits', () => {
      expect(parseMoney('0', true).toFixed(2)).toBe('0.00');
    });
  });

  describe('decimal precision', () => {
    it('adds decimals without floating-point errors', () => {
      const result = new MoneyDecimal('0.1').plus('0.2');

      expect(result.toFixed(2)).toBe('0.30');
    });

    it('preserves precision for large monetary amounts', () => {
      const result = new MoneyDecimal(MAX_MONEY).minus('0.01');

      expect(result.toFixed(2)).toBe('9999999999999999.98');
    });
  });
});
