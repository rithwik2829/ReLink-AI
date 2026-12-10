/**
 * Privacy-by-design helpers:
 * 1. Detect ID card / sensitive document patterns so personal numbers are never stored or echoed.
 * 2. Ensure Verifier questions never leak substrings of the server-only finder secret.
 */

const ID_PATTERNS = [
  /\b\d{3}-\d{2}-\d{4}\b/g, // SSN-like
  /\b\d{9,16}\b/g, // Long ID / card numbers
  /\b[A-Z]{1,2}\d{6,9}\b/g, // Passport / campus ID formats
];

export function redactPotentialIds(text: string): { sanitized: string; redacted: boolean } {
  let sanitized = text;
  let redacted = false;
  for (const pattern of ID_PATTERNS) {
    if (pattern.test(sanitized)) {
      redacted = true;
      sanitized = sanitized.replace(pattern, "[ID-REDACTED]");
    }
  }
  return { sanitized, redacted };
}

export function questionLeaksSecret(questionText: string, secretDetail: string): boolean {
  const qLower = questionText.toLowerCase();
  const secretTokens = secretDetail
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((tok) => tok.length >= 4);

  // Common generic words that do not reveal the secret itself
  const safeWords = new Set([
    "inside", "pocket", "case", "zipper", "back", "front", "sticker",
    "note", "card", "name", "color", "small", "under", "there", "with",
  ]);

  let matchedSecretWords = 0;
  for (const token of secretTokens) {
    if (safeWords.has(token)) continue;
    if (qLower.includes(token)) {
      matchedSecretWords += 1;
    }
  }

  return matchedSecretWords >= 1;
}
