
import {
  CheckCircle2,
  XCircle,
  ShieldQuestion,
  Building2,
  FileText,
} from "lucide-react";

import type { ValidationResult } from "../types";

interface ResultCardProps {
  result: ValidationResult;
}

export default function ResultCard({ result }: ResultCardProps) {
  const statusConfig = {
    VALID: {
      label: "Valid",
      icon: CheckCircle2,
      style: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    INVALID: {
      label: "Invalid",
      icon: XCircle,
      style: "bg-red-50 text-red-700 border-red-200",
    },
    UNVERIFIED: {
      label: "Unverified",
      icon: ShieldQuestion,
      style: "bg-amber-50 text-amber-700 border-amber-200",
    },
  };

  const status = statusConfig[result.status];
  const StatusIcon = status.icon;

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      {/* Identifier and status */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">
            {result.identifierType}
          </p>

          <h3 className="break-all font-mono text-sm font-semibold text-slate-800">
            {result.normalizedInput || "Empty input"}
          </h3>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${status.style}`}
        >
          <StatusIcon size={14} />
          {status.label}
        </span>
      </div>

      {/* CIN details */}
      {result.cinDetails && (
        <div className="mt-4 rounded-lg bg-slate-50 p-3">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Building2 size={16} />
            CIN details
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-slate-400">State</p>
              <p className="mt-1 font-medium text-slate-700">
                {result.cinDetails.state}
              </p>
            </div>

            <div>
              <p className="text-slate-400">Incorporation year</p>
              <p className="mt-1 font-medium text-slate-700">
                {result.cinDetails.incorporationYear}
              </p>
            </div>

            <div>
              <p className="text-slate-400">Company type</p>
              <p className="mt-1 font-medium text-slate-700">
                {result.cinDetails.companyType}
              </p>
            </div>

            <div>
              <p className="text-slate-400">Listing status</p>
              <p className="mt-1 font-medium text-slate-700">
                {result.cinDetails.listingStatus}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Company registry details */}
      {result.companyDetails && (
        <div className="mt-3 rounded-lg bg-slate-50 p-3">
          <p className="text-sm font-semibold text-slate-800">
            {result.companyDetails.companyName}
          </p>

          {result.companyDetails.companyStatus && (
            <p className="mt-1 text-xs text-slate-600">
              Company status: {result.companyDetails.companyStatus}
            </p>
          )}
        </div>
      )}

      {/* LLP details */}
      {result.llpDetails && (
        <div className="mt-3 rounded-lg bg-slate-50 p-3">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <FileText size={16} />
            LLP details
          </div>

          <p className="font-medium text-slate-800">
            {result.llpDetails.llpName}
          </p>

          {result.llpDetails.state && (
            <p className="mt-1 text-xs text-slate-600">
              State: {result.llpDetails.state}
            </p>
          )}

          {result.llpDetails.llpStatus && (
            <p className="mt-1 text-xs text-slate-600">
              Status: {result.llpDetails.llpStatus}
            </p>
          )}
        </div>
      )}

      {/* Errors and verification note */}
      <div className="mt-3 border-t border-slate-100 pt-3">
        {result.errors.length > 0 ? (
          <div>
            <p className="mb-2 text-xs font-semibold text-red-600">
              Validation issues
            </p>

            <ul className="space-y-1">
              {result.errors.map((error, index) => (
                <li
                  key={`${error.code}-${index}`}
                  className="text-xs text-red-600"
                >
                  <span className="font-semibold">{error.code}:</span>{" "}
                  {error.message}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            {result.registryVerified
              ? "Matched with registry data."
              : "Format check passed. Registry existence is not verified."}
          </p>
        )}
      </div>
    </article>
  );
}
