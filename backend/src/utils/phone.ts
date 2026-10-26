// backend/src/utils/phone.ts
// Normalizador canônico oficial documentado

export function normalizeBrazilianPhone(rawPhone: string): { valid: boolean; normalized: string } {
  let digits = rawPhone.replace(/\D/g, '');
  
  // Remove zero à esquerda do DDD
  if (digits.startsWith('0')) digits = digits.slice(1);
  // Adiciona DDI 55 se ausente
  if (!digits.startsWith('55') && (digits.length === 10 || digits.length === 11)) {
    digits = '55' + digits;
  }
  // Se for celular brasileiro (DDI 55 + DDD 2 dígitos + número)
  if (digits.startsWith('55') && digits.length === 12) {
    const ddd = parseInt(digits.slice(2, 4), 10);
    // Se o primeiro dígito do número for >= 6, é celular -> insere o 9º dígito
    if (ddd >= 11 && ddd <= 99) {
      const ninthDigit = digits[4];
      if (['6','7','8','9'].includes(ninthDigit)) {
        digits = digits.slice(0, 4) + '9' + digits.slice(4);
      }
    }
  }
  return { valid: digits.length === 13, normalized: digits };
}
