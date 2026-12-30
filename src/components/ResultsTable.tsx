
import {
  CheckCircle2,
  XCircle,
  ShieldQuestion,
  Building2,
  FileText,
} from "lucide-react";

import type { ValidationResult } from "../types";

interface ResultsTableProps {
  results: ValidationResult[];
}

function StatusBadge({ status }: { status: ValidationResult["status"] }) {
  const styles = {
    VALID: "bg-emerald-50 text-emerald-700 border-emerald-200",
    INVALID: "bg-red-50 text-red-700 border-red-200",
    UNVERIFIED: "bg-amber-50 text-amber-700 border-amber-200",
  };

  const icons = {
    VALID: <CheckCircle2 size={14} />,
    INVALID: <XCircle size={14} />,
    UNVERIFIED: <ShieldQuestion size={14} />,
  };

  const labels = {
    VALID: "Valid",
    INVALID: "Invalid",
    UNVERIFIED: "Unverified",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {icons[status]}
      {labels[status]}
    </span>
  );
}

export default function ResultsTable({ results }: ResultsTableProps) {
  if (results.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <FileText className="mx-auto mb-3 text-slate-400" size={32} />
        <h3 className="font-semibold text-slate-800">No results yet</h3>
        <p className="mt-1 text-sm text-slate-500">
          Enter CINs or LLPINs and click Validate to see results.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="font-semibold text-slate-900">Validation Results</h2>
          <p className="mt-1 text-xs text-slate-500">
            {results.length} identifier(s) processed
          </p>
        </div>
        <Building2 className="text-slate-400" size={20} />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3">Identifier</th>
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Entity details</th>
              <th className="px-5 py-3">Errors / Notes</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {results.map((result, index) => (
              <tr
                key={`${result.normalizedInput}-${index}`}
                className="align-top transition hover:bg-slate-50"
              >
                <td className="px-5 py-4">
                  <span className="font-mono font-semibold text-slate-800">
                    {result.normalizedInput || "—"}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
                    {result.identifierType}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <StatusBadge status={result.status} />
                </td>

                <td className="max-w-xs px-5 py-4 text-slate-600">
                  {result.cinDetails && (
                    <div className="space-y-1">
                      <p>
                        <strong>State:</strong> {result.cinDetails.state}
                      </p>
                      <p>
                        <strong>Year:</strong>{" "}
                        {result.cinDetails.incorporationYear}
                      </p>
                      <p>
                        <strong>Company type:</strong>{" "}
                        {result.cinDetails.companyType}
                      </p>
                      <p>
                        <strong>Listing:</strong>{" "}
                        {result.cinDetails.listingStatus}
                      </p>
                    </div>
                  )}

                  {result.companyDetails && (
                    <div className="mt-2 border-t border-slate-100 pt-2">
                      <p className="font-semibold text-slate-800">
                        {result.companyDetails.companyName}
                      </p>
                      {result.companyDetails.companyStatus && (
                        <p>
                          <strong>Company status:</strong>{" "}
                          {result.companyDetails.companyStatus}
                        </p>
                      )}
                    </div>
                  )}

                  {result.llpDetails && (
                    <div className="space-y-1">
                      <p className="font-semibold text-slate-800">
                        {result.llpDetails.llpName}
                      </p>
                      {result.llpDetails.incorporationDate && (
                        <p>
                          <strong>Incorporated:</strong>{" "}
                          {result.llpDetails.incorporationDate}
                        </p>
                      )}
                      {result.llpDetails.state && (
                        <p>
                          <strong>State:</strong> {result.llpDetails.state}
                        </p>
                      )}
                      {result.llpDetails.llpStatus && (
                        <p>
                          <strong>Status:</strong> {result.llpDetails.llpStatus}
                        </p>
                      )}
                    </div>
                  )}

                  {!result.cinDetails &&
                    !result.companyDetails &&
                    !result.llpDetails && (
                      <span className="text-slate-400">No details available</span>
                    )}
                </td>

                <td className="max-w-xs px-5 py-4">
                  {result.errors.length > 0 ? (
                    <ul className="space-y-1">
                      {result.errors.map((error, errorIndex) => (
                        <li
                          key={`${error.code}-${errorIndex}`}
                          className="text-xs text-red-600"
                        >
                          <span className="font-semibold">{error.code}:</span>{" "}
                          {error.message}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">
                      {result.registryVerified
                        ? "Matched with registry data."
                        : "Format check passed. Registry existence not verified."}
                    </p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-t border-slate-100 bg-slate-50 px-5 py-3">
        <p className="text-xs text-slate-500">
          A structurally valid identifier is not necessarily an existing or
          active company. Registry verification requires a trusted MCA data match.
        </p>
      </div>
    </div>
  );
}
