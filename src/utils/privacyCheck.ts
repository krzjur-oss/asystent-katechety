export type PiiSeverity = 'block' | 'warn';

export type PiiKind =
  | 'pesel'
  | 'email'
  | 'phone'
  | 'possible_id_number'
  | 'labeled_name'
  | 'street_address'
  | 'birth_date';

export interface PiiFinding {
  fieldLabel: string;
  kind: PiiKind;
  severity: PiiSeverity;
  message: string;
}

export interface PiiScanResult {
  hasBlockingFindings: boolean;
  findings: PiiFinding[];
}

export const PII_DETECTOR_DISCLAIMER =
  'Automatyczne wykrywanie ogranicza ryzyko, ale nie rozpoznaje wszystkich danych osobowych i nie zastępuje ostrożności katechety. Przed wysłaniem do AI sprawdź ręcznie, czy tekst nie zawiera danych identyfikujących ucznia, rodziny ani informacji wrażliwych.';

const PESEL_WEIGHTS = [1, 3, 7, 9, 1, 3, 7, 9, 1, 3] as const;

export function isValidPeselChecksum(digits: string): boolean {
  if (!/^\d{11}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i += 1) {
    sum += Number(digits[i]) * PESEL_WEIGHTS[i];
  }
  const expected = (10 - (sum % 10)) % 10;
  return expected === Number(digits[10]);
}

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const ELEVEN_DIGITS_RE = /(?<!\d)(\d{11})(?!\d)/g;
const POLISH_PHONE_RE =
  /(?:^|[^\d])(?:\+?48[\s.-]?)?(?:[4-8]\d{2}[\s.-]\d{3}[\s.-]\d{3}|[4-8]\d{8}|\d{2}[\s.-]\d{3}[\s.-]\d{2}[\s.-]\d{2})(?!\d)/;
const STREET_ADDRESS_RE =
  /\b(?:ul\.|al\.|os\.)\s+[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+(?:\s+[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+)?\s+\d+[a-zA-Z]?\b/;
const LABELED_NAME_RE =
  /\b(?:uczeń|uczennica|nazwisko|imię i nazwisko|rodzic|opiekun)\s*[:\-]\s*[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+/;
const BIRTH_DATE_RE = /\b(?:ur\.|urodzon[ya]|data ur\.)\s*\d{1,2}[.\-/]\d{1,2}[.\-/]\d{2,4}\b/i;

/**
 * Wykrywa typowe identyfikatory przed wysłaniem tekstu do usługi AI.
 * Nie zapisuje ani nie zwraca wykrytych wartości — wyłącznie rodzaj ryzyka i etykietę pola.
 */
export function scanTextForPotentialPii(
  fields: Array<{ label: string; value: string }>
): PiiScanResult {
  const findings: PiiFinding[] = [];

  for (const field of fields) {
    const text = field.value || '';
    if (!text.trim()) continue;

    if (EMAIL_RE.test(text)) {
      findings.push({
        fieldLabel: field.label,
        kind: 'email',
        severity: 'block',
        message: 'Wykryto adres e-mail. Usuń go przed wysłaniem do AI.',
      });
    }

    let foundValidPesel = false;
    let foundElevenDigits = false;
    ELEVEN_DIGITS_RE.lastIndex = 0;
    let match: RegExpExecArray | null = ELEVEN_DIGITS_RE.exec(text);
    while (match) {
      foundElevenDigits = true;
      if (isValidPeselChecksum(match[1])) {
        foundValidPesel = true;
        break;
      }
      match = ELEVEN_DIGITS_RE.exec(text);
    }

    if (foundValidPesel) {
      findings.push({
        fieldLabel: field.label,
        kind: 'pesel',
        severity: 'block',
        message: 'Wykryto ciąg cyfr odpowiadający numerowi PESEL. Wysyłka została zablokowana.',
      });
    } else if (foundElevenDigits) {
      findings.push({
        fieldLabel: field.label,
        kind: 'possible_id_number',
        severity: 'warn',
        message: 'Wykryto 11-cyfrowy numer — upewnij się, że nie jest to identyfikator ucznia.',
      });
    }

    if (POLISH_PHONE_RE.test(text)) {
      findings.push({
        fieldLabel: field.label,
        kind: 'phone',
        severity: 'block',
        message: 'Wykryto ciąg cyfr przypominający numer telefonu. Usuń go przed wysłaniem do AI.',
      });
    }

    if (LABELED_NAME_RE.test(text)) {
      findings.push({
        fieldLabel: field.label,
        kind: 'labeled_name',
        severity: 'warn',
        message: 'Wykryto zapis mogący zawierać imię lub nazwisko ucznia/rodzica.',
      });
    }

    if (STREET_ADDRESS_RE.test(text)) {
      findings.push({
        fieldLabel: field.label,
        kind: 'street_address',
        severity: 'warn',
        message: 'Wykryto zapis przypominający adres zamieszkania.',
      });
    }

    if (BIRTH_DATE_RE.test(text)) {
      findings.push({
        fieldLabel: field.label,
        kind: 'birth_date',
        severity: 'warn',
        message: 'Wykryto zapis przypominający datę urodzenia.',
      });
    }
  }

  return {
    hasBlockingFindings: findings.some((f) => f.severity === 'block'),
    findings,
  };
}
