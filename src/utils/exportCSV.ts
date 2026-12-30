
import type { ValidationResult } from "../types";

function escapeCSV(value: string | number | boolean): string {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export function exportResultsToCSV(results: ValidationResult[]): void {
  if (results.length === 0) return;

  const headers = [
    "Input",
    "Normalized Identifier",
    "Identifier Type",
    "Status",
    "Registry Verified",
    "Company / LLP Name",
    "State",
    "Incorporation Year",
    "Company Type",
    "Listing Status",
    "Errors",
  ];

  const rows = results.map((result) => [
    result.input,
    result.normalizedInput,
    result.identifierType,
    result.status,
    result.registryVerified ? "Yes" : "No",
    result.companyDetails?.companyName ??
      result.llpDetails?.llpName ??
      "",
    result.cinDetails?.state ?? result.llpDetails?.state ?? "",
    result.cinDetails?.incorporationYear ?? "",
    result.cinDetails?.companyType ?? "",
    result.cinDetails?.listingStatus ?? "",
    result.errors
      .map((error) => `${error.code}: ${error.message}`)
      .join("; "),
  ]);

  const csvContent = [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) => row.map(escapeCSV).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF", csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `cin-checker-results-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}
