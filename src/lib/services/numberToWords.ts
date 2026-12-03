/**
 * Convertit un nombre en toutes lettres en français
 * Utilisé pour les montants sur les factures
 */

const UNITS = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
const TENS = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];

/**
 * Convertit un nombre (0-99) en mots
 */
function convertTwoDigits(num: number): string {
  if (num < 20) {
    return UNITS[num];
  }

  const tens = Math.floor(num / 10);
  const units = num % 10;

  if (tens === 7 || tens === 9) {
    // Cas particuliers : 70-79 et 90-99
    const base = tens === 7 ? 'soixante' : 'quatre-vingt';
    if (units === 0) {
      return tens === 7 ? 'soixante-dix' : 'quatre-vingt-dix';
    }
    if (units === 1 && tens === 9) {
      return 'quatre-vingt-onze';
    }
    return `${base}-${UNITS[10 + units]}`;
  }

  if (units === 0) {
    return TENS[tens];
  }

  if (units === 1 && tens !== 8) {
    return `${TENS[tens]}-et-un`;
  }

  return `${TENS[tens]}-${UNITS[units]}`;
}

/**
 * Convertit un nombre (0-999) en mots
 */
function convertThreeDigits(num: number): string {
  if (num < 100) {
    return convertTwoDigits(num);
  }

  const hundreds = Math.floor(num / 100);
  const remainder = num % 100;

  if (hundreds === 1) {
    if (remainder === 0) {
      return 'cent';
    }
    return `cent ${convertTwoDigits(remainder)}`;
  }

  if (remainder === 0) {
    return `${UNITS[hundreds]} cents`;
  }

  return `${UNITS[hundreds]} cent ${convertTwoDigits(remainder)}`;
}

/**
 * Convertit un nombre en toutes lettres
 * @param num - Le nombre à convertir (entier positif)
 * @returns Le nombre en toutes lettres
 */
export function numberToWords(num: number): string {
  if (num === 0) {
    return 'zéro';
  }

  if (num < 0) {
    return `moins ${numberToWords(-num)}`;
  }

  const parts: string[] = [];

  // Milliards
  if (num >= 1_000_000_000) {
    const milliards = Math.floor(num / 1_000_000_000);
    parts.push(`${convertThreeDigits(milliards)} milliard${milliards > 1 ? 's' : ''}`);
    num %= 1_000_000_000;
  }

  // Millions
  if (num >= 1_000_000) {
    const millions = Math.floor(num / 1_000_000);
    parts.push(`${convertThreeDigits(millions)} million${millions > 1 ? 's' : ''}`);
    num %= 1_000_000;
  }

  // Milliers
  if (num >= 1000) {
    const milliers = Math.floor(num / 1000);
    if (milliers === 1) {
      parts.push('mille');
    } else {
      parts.push(`${convertThreeDigits(milliers)} mille`);
    }
    num %= 1000;
  }

  // Centaines
  if (num > 0) {
    parts.push(convertThreeDigits(num));
  }

  return parts.join(' ');
}

/**
 * Convertit un montant en toutes lettres avec devise
 * @param amount - Le montant à convertir
 * @param currency - La devise (par défaut : FCFA)
 * @returns Le montant en toutes lettres
 */
export function amountToWords(amount: number, currency: string = 'FCFA'): string {
  const words = numberToWords(amount);
  return `${words} ${currency}`;
}
