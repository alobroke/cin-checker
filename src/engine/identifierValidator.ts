
import type {
  ValidationResult,
} from "../types";

import { validateCIN } from "./cinValidator";
import { validateLLPIN } from "./llpinValidator";
import { normalizeIdentifier } from "../utils/normalize";

export function validateIdentifier(input: string): ValidationResult {
  const normalized = normalizeIdentifier(input);

  // Empty input
  if (!normalized) {
    return {
      input,
      normalizedInput: normalized,
      identifierType: "UNKNOWN",
      status: "INVALID",
      errors: [
        {
          code: "EMPTY_INPUT",
          message: "Please enter a CIN or LLPIN.",
        },
      ],
      registryVerified: false,
    };
  }

  // Detect CIN by its expected length
  if (normalized.length === 21) {
    return validateCIN(input);
  }

  // Detect LLPIN by its expected structure
  if (/^[A-Z]{3}-?\d{4}$/.test(normalized)) {
    return validateLLPIN(input);
  }

  // Unknown identifier
  return {
    input,
    normalizedInput: normalized,
    identifierType: "UNKNOWN",
    status: "INVALID",
    errors: [
      {
        code: "UNKNOWN_IDENTIFIER",
        message:
          "Identifier does not match the expected CIN or LLPIN format.",
      },
    ],
    registryVerified: false,
  };
}
