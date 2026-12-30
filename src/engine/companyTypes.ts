
export const COMPANY_TYPES: Record<string, string> = {
  PLC: "Public Limited Company",
  PTC: "Private Limited Company",
  OPC: "One Person Company",
  NPL: "Not-for-profit Licensed Company",
};

export function getCompanyType(code: string): string | undefined {
  return COMPANY_TYPES[code.toUpperCase()];
}

export function isValidCompanyType(code: string): boolean {
  return code.toUpperCase() in COMPANY_TYPES;
}
