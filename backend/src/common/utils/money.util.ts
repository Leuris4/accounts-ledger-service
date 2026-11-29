import { BadRequestException } from '@nestjs/common';
import Decimal from 'decimal.js';

export const MoneyDecimal = Decimal.clone({
  precision: 40,
});

export const MONEY_PATTERN = /^\d{1,16}(\.\d{1,2})?$/;

export const MAX_MONEY = '9999999999999999.99';

export function parseMoney(value: string, allowZero = false): Decimal {
  if (!MONEY_PATTERN.test(value)) {
    throw new BadRequestException('Invalid monetary amount');
  }

  const amount = new MoneyDecimal(value);

  if (amount.isNegative() || amount.gt(MAX_MONEY) || (!allowZero && amount.isZero())) {
    throw new BadRequestException('Invalid monetary amount');
  }

  return amount;
}
