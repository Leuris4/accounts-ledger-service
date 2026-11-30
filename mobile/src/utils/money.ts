const MONEY_PATTERN = /^\d{1,16}(\.\d{1,2})?$/;

export function isValidMoney(
  value: string,
  allowZero = false,
): boolean {
  return (
    MONEY_PATTERN.test(value) &&
    (allowZero || /[1-9]/.test(value))
  );
}

export function formatMoney(value: string): string {
  const [integer, decimals = ''] = value.split('.');

  const formatted = integer.replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ',',
  );

  return `RD$ ${formatted}.${decimals.padEnd(2, '0')}`;
}