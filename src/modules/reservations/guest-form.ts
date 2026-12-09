export const MAX_PARTY_SIZE = 20;
export const MAX_NAME_LENGTH = 60;

/** Returns an error message for the fields every guest form shares, or null when valid. */
export function validateGuest(name: string, partySize: number): string | null {
  const trimmed = name.trim();
  if (trimmed.length === 0) return "Informe o nome do cliente ou do grupo.";
  if (trimmed.length > MAX_NAME_LENGTH) return `O nome pode ter até ${MAX_NAME_LENGTH} caracteres.`;
  if (!Number.isInteger(partySize) || partySize < 1 || partySize > MAX_PARTY_SIZE) {
    return `A quantidade de pessoas deve ficar entre 1 e ${MAX_PARTY_SIZE}.`;
  }
  return null;
}
