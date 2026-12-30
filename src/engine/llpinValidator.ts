
import type {
  ValidationError,
  ValidationResult,
} from "../types";

import { normalizeIdentifier } from "../utils/normalize";

export function validateLLPIN(input: string): ValidationResult {
  const llpin = normalizeIdentifier(input);

  const errors: ValidationError[] = [];

  // 1. Check empty input
  if (!llpin) {
    return {
      input,
      normalizedInput: llpin,
      identifierType: "LLPIN",
      status: "INVALID",
      errors: [
        {
          code: "EMPTY_INPUT",
          message: "LLPIN cannot be empty.",
        },
      ],
      registryVerified: false,
    };
  }

  // 2. Remove optional hyphen for validation
  const normalized = llpin.replace("-", "");

  // 3. Check total length
  if (normalized.length !== 7) {
    return {
      input,
      normalizedInput: llpin,
      identifierType: "LLPIN",
      status: "INVALID",
      errors: [
        {
          code: "INVALID_LENGTH",
          message: `LLPIN must contain 7 characters excluding the optional hyphen. Found ${normalized.length}.`,
        },
      ],
      registryVerified: false,
    };
  }

  // 4. Extract components
  const alphabeticPart = normalized.slice(0, 3);
  const numericPart = normalized.slice(3, 7);

  // 5. Validate alphabetic prefix
  if (!/^[A-Z]{3}$/.test(alphabeticPart)) {
    errors.push({
      code: "INVALID_PREFIX",
      message: "The first 3 characters must be uppercase English letters.",
      position: 1,
    });
  }

  // 6. Validate numeric suffix
  if (!/^\d{4}$/.test(numericPart)) {
    errors.push({
      code: "INVALID_NUMBER",
      message: "The last 4 characters must be numeric digits.",
      position: 4,
    });
  }

  // 7. Validate hyphen placement
  if (llpin.includes("-") && !/^[A-Z]{3}-\d{4}$/.test(llpin)) {
    errors.push({
      code: "INVALID_HYPHEN_POSITION",
      message: "The optional hyphen must appear after the first 3 letters.",
      position: 4,
    });
  }

  // 8. Return invalid result
  if (errors.length > 0) {
    return {
      input,
      normalizedInput: llpin,
      identifierType: "LLPIN",
      status: "INVALID",
      errors,
      registryVerified: false,
    };
  }

  // 9. Valid format, MCA verification pending
  return {
    input,
    normalizedInput: llpin,
    identifierType: "LLPIN",
    status: "UNVERIFIED",
    errors: [],
    registryVerified: false,
  };
}
