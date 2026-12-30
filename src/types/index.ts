
export type IdentifierType = "CIN" | "LLPIN" | "UNKNOWN";

export type ValidationStatus =
  | "VALID"
  | "INVALID"
  | "UNVERIFIED";

export interface ValidationError {
  code: string;
  message: string;
  position?: number;
}

export interface CINDetails {
  cin: string;
  listingStatus: "Listed" | "Unlisted";
  industryCode: string;
  stateCode: string;
  state: string;
  incorporationYear: number;
  companyTypeCode: string;
  companyType: string;
  rocRegistrationNumber: string;
}

export interface CompanyDetails {
  cin: string;
  companyName: string;
  incorporationDate?: string;
  companyType: string;
  listingStatus: "Listed" | "Unlisted";
  state: string;
  industryCode: string;
  rocCode: string;
  companyStatus?: string;
  registeredAddress?: string;
  authorisedCapital?: number;
  paidUpCapital?: number;
}

export interface LLPDetails {
  llpin: string;
  llpName: string;
  incorporationDate?: string;
  state?: string;
  llpStatus?: string;
  registeredAddress?: string;
}

export interface ValidationResult {
  input: string;
  normalizedInput: string;
  identifierType: IdentifierType;
  status: ValidationStatus;
  errors: ValidationError[];
  cinDetails?: CINDetails;
  companyDetails?: CompanyDetails;
  llpDetails?: LLPDetails;
  registryVerified: boolean;
}

export interface ValidationSummary {
  total: number;
  valid: number;
  invalid: number;
  unverified: number;
  companies: number;
  llps: number;
}
