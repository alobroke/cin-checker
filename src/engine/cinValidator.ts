
import type {
  CINDetails,
  ValidationError,
  ValidationResult,
} from "../types";

import { getStateName } from "./stateCodes";
import { getCompanyType } from "./companyTypes";
import { normalizeIdentifier } from "../utils/normalize";

export function validateCIN(input: string): ValidationResult {
  const cin = normalizeIdentifier(input);

  const errors: ValidationError[] = [];

  // 1. Check empty input
  if (!cin) {
    return {
      input,
      normalizedInput: cin,
      identifierType: "CIN",
      status: "INVALID",
      errors: [
        {
          code: "EMPTY_INPUT",
          message: "CIN cannot be empty.",
        },
      ],
      registryVerified: false,
    };
  }

  // 2. Check CIN length
  if (cin.length !== 21) {
    return {
      input,
      normalizedInput: cin,
      identifierType: "CIN",
      status: "INVALID",
      errors: [
        {
          code: "INVALID_LENGTH",
          message: `CIN must contain exactly 21 characters. Found ${cin.length}.`,
        },
      ],
      registryVerified: false,
    };
  }

  // 3. Extract CIN components
  const listingCode = cin[0];
  const industryCode = cin.slice(1, 6);
  const stateCode = cin.slice(6, 8);
  const yearCode = cin.slice(8, 12);
  const companyTypeCode = cin.slice(12, 15);
  const rocNumber = cin.slice(15, 21);

  // 4. Validate listing status
  if (listingCode !== "L" && listingCode !== "U") {
    errors.push({
      code: "INVALID_LISTING_STATUS",
      message: "Listing status must be L (Listed) or U (Unlisted).",
      position: 1,
    });
  }

  // 5. Validate industry code
  if (!/^\d{5}$/.test(industryCode)) {
    errors.push({
      code: "INVALID_INDUSTRY_CODE",
      message: "Industry code must contain exactly 5 digits.",
      position: 2,
    });
  }

  // 6. Validate state code
  const state = getStateName(stateCode);

  if (!state) {
    errors.push({
      code: "INVALID_STATE_CODE",
      message: `Unrecognized state code: ${stateCode}.`,
      position: 7,
    });
  }

  // 7. Validate incorporation year
  const currentYear = new Date().getFullYear();
  const incorporationYear = Number(yearCode);

  if (!/^\d{4}$/.test(yearCode)) {
    errors.push({
      code: "INVALID_YEAR_FORMAT",
      message: "Incorporation year must contain exactly 4 digits.",
      position: 9,
    });
  } else if (
    incorporationYear < 1857 ||
    incorporationYear > currentYear
  ) {
    errors.push({
      code: "INVALID_YEAR",
      message: `Incorporation year must be between 1857 and ${currentYear}.`,
      position: 9,
    });
  }

  // 8. Decode company type
  const companyType = getCompanyType(companyTypeCode);

  if (!/^[A-Z]{3}$/.test(companyTypeCode)) {
    errors.push({
      code: "INVALID_COMPANY_TYPE_FORMAT",
      message: "Company type must contain exactly 3 uppercase letters.",
      position: 13,
    });
  }

  // 9. Validate ROC registration number
  if (!/^\d{6}$/.test(rocNumber)) {
    errors.push({
      code: "INVALID_ROC_NUMBER",
      message: "ROC registration number must contain exactly 6 digits.",
      position: 16,
    });
  }

  // 10. Return invalid result if structural errors exist
  if (errors.length > 0) {
    return {
      input,
      normalizedInput: cin,
      identifierType: "CIN",
      status: "INVALID",
      errors,
      registryVerified: false,
    };
  }

  // 11. Decode CIN
  const cinDetails: CINDetails = {
    cin,
    listingStatus:
      listingCode === "L" ? "Listed" : "Unlisted",
    industryCode,
    stateCode,
    state: state!,
    incorporationYear,
    companyTypeCode,
    companyType:
      companyType ?? "Unknown company classification",
    rocRegistrationNumber: rocNumber,
  };

  // 12. Format is valid, but MCA lookup is not implemented yet
  return {
    input,
    normalizedInput: cin,
    identifierType: "CIN",
    status: "UNVERIFIED",
    errors: [],
    cinDetails,
    registryVerified: false,
  };
}
