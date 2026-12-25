// backend/src/utils/phone.ts
// Normalizador canônico oficial documentado

/**
 * Telefone digitado por uma pessoa (com ou sem 55, com ou sem o 9º dígito, celular ou fixo),
 * no mesmo formato em que o WhatsApp grava os clientes. Retorna null se estiver incompleto.
 */
export function parseTypedPhone(typed: unknown): string | null {
  let digits = String(typed ?? '').replace(/\D/g, '').replace(/^0+/, '');
  // 10 ou 11 dígitos são sempre DDD + número, inclusive no DDD 55
  if (digits.length === 10 || digits.length === 11) digits = '55' + digits;
  const { normalized } = normalizeBrazilianPhone(digits);
  return /^55[1-9]{2}(9\d{8}|[2-5]\d{7})$/.test(normalized) ? normalized : null;
}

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
