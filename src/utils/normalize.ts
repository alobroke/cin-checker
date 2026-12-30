
export function normalizeIdentifier(value: string): string {
  return value.trim().toUpperCase();
}

export function extractIdentifiers(input: string): string[] {
  return input
    .split(/\r?\n/)
    .map(normalizeIdentifier)
    .filter((identifier) => identifier.length > 0);
}
