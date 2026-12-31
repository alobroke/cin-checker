
import { useMemo, useState } from "react";
import { ShieldCheck, Info, AlertCircle } from "lucide-react";

import Header from "./components/Header";
import IdentifierInput from "./components/IdentifierInput";
import StatsCards from "./components/StatsCards";
import ResultsTable from "./components/ResultsTable";
import ResultCard from "./components/ResultCard";
import ExportButton from "./components/ExportButton";

import { validateIdentifier } from "./engine/identifierValidator";
import { extractIdentifiers } from "./utils/normalize";
import {
  verifyCompanies,
  verifyLLP,
} from "./services/companyApi";

import type {
  ValidationResult,
  ValidationSummary,
} from "./types";

function App() {
  const [input, setInput] = useState("");
  const [results, setResults] = useState<ValidationResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const summary = useMemo<ValidationSummary>(() => ({
    total: results.length,
    valid: results.filter((r) => r.status === "VALID").length,
    invalid: results.filter((r) => r.status === "INVALID").length,
    unverified: results.filter((r) => r.status === "UNVERIFIED").length,
    companies: results.filter((r) => r.identifierType === "CIN").length,
    llps: results.filter((r) => r.identifierType === "LLPIN").length,
  }), [results]);

  async function handleValidate() {
    const identifiers = extractIdentifiers(input);

    if (identifiers.length === 0) {
      setResults([]);
      setApiError("Please enter at least one CIN or LLPIN.");
      return;
    }

    setLoading(true);
    setApiError("");

    const localResults = identifiers.map((identifier) =>
      validateIdentifier(identifier)
    );

    const validCins = localResults
      .filter(
        (result) =>
          result.identifierType === "CIN" &&
          result.status === "UNVERIFIED" &&
          result.errors.length === 0
      )
      .map((result) => result.normalizedInput);

    const validLlps = localResults
      .filter(
        (result) =>
          result.identifierType === "LLPIN" &&
          result.status === "UNVERIFIED" &&
          result.errors.length === 0
      )
      .map((result) => result.normalizedInput);

    let companyRecords: Awaited<
      ReturnType<typeof verifyCompanies>
    > = [];

    const llpRecords: Awaited<
      ReturnType<typeof verifyLLP>
    >[] = [];

    const errors: string[] = [];

    // Verify CIN records independently.
    if (validCins.length > 0) {
      try {
        companyRecords = await verifyCompanies(validCins);
      } catch (error) {
        console.error("CIN verification error:", error);
        errors.push("Company database connection failed.");
      }
    }

    // Verify LLPIN records independently.
    if (validLlps.length > 0) {
      const responses = await Promise.allSettled(
        validLlps.map((llpin) => verifyLLP(llpin))
      );

      responses.forEach((response) => {
        if (response.status === "fulfilled") {
          llpRecords.push(response.value);
        } else {
          console.error("LLPIN verification error:", response.reason);
        }
      });

      if (responses.some((response) => response.status === "rejected")) {
        errors.push("LLP database connection failed.");
      }
    }

    const companyMap = new Map(
      companyRecords.map((record) => [record.cin, record])
    );

    const llpMap = new Map(
      llpRecords.map((record) => [
        record.llpin.replace(/-/g, ""),
        record,
      ])
    );

    const finalResults: ValidationResult[] = localResults.map((result) => {
      // CIN registry verification.
      if (result.identifierType === "CIN") {
        if (result.errors.length > 0) {
          return result;
        }

        const company = companyMap.get(result.normalizedInput);

        if (!company?.verified) {
          return {
            ...result,
            status: "UNVERIFIED",
            registryVerified: false,
          };
        }

        return {
          ...result,
          status: "VALID",
          registryVerified: true,
          companyDetails: {
            cin: company.cin,
            companyName: company.company_name ?? "Unknown",
            incorporationDate: company.registration_date,
            companyType: company.company_class ?? "Unknown",
            listingStatus:
              company.listing_status?.toLowerCase() === "listed"
                ? "Listed"
                : "Unlisted",
            state: company.state ?? "Unknown",
            industryCode: company.industrial_classification ?? "",
            rocCode: company.roc ?? "",
            companyStatus: company.company_status,
            registeredAddress: company.address,
            authorisedCapital: company.authorized_capital,
            paidUpCapital: company.paidup_capital,
          },
        };
      }

      // LLPIN registry verification.
      if (result.identifierType === "LLPIN") {
        if (result.errors.length > 0) {
          return result;
        }

        const llp = llpMap.get(
          result.normalizedInput.replace(/-/g, "")
        );

        if (!llp?.verified) {
          return {
            ...result,
            status: "UNVERIFIED",
            registryVerified: false,
          };
        }

        return {
          ...result,
          status: "VALID",
          registryVerified: true,
          companyDetails: {
            cin: llp.llpin,
            companyName: llp.llp_name ?? "Unknown",
            incorporationDate: llp.registration_date,
            companyType: "Limited Liability Partnership",
            listingStatus: "Unlisted",
            state: llp.state ?? "Unknown",
            industryCode: llp.industrial_classification ?? "",
            rocCode: llp.roc ?? "",
            companyStatus: llp.status,
            registeredAddress: llp.address,
          },
        };
      }

      return result;
    });

    setResults(finalResults);

    if (errors.length > 0) {
      setApiError(
        `${errors.join(" ")} Some identifiers may show format-only results.`
      );
    }

    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header />

      <main
        id="checker"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <section className="mb-8">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="text-blue-600" size={24} />
            <span className="text-sm font-semibold text-blue-600">
              FILESURE IDENTIFIER VALIDATION
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            CIN & LLPIN Checker
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            Validate Corporate Identification Numbers and Limited
            Liability Partnership Identification Numbers against
            imported MCA Company and LLP Master Data.
          </p>
        </section>

        <section className="mb-6">
          <IdentifierInput
            value={input}
            onChange={setInput}
            onValidate={handleValidate}
            loading={loading}
          />
        </section>

        {apiError && (
          <div className="mb-6 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {apiError}
          </div>
        )}

        {results.length > 0 && (
          <>
            <section className="mb-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold">
                  Validation Overview
                </h2>

                <ExportButton results={results} />
              </div>

              <StatsCards summary={summary} />
            </section>

            <section className="mb-8">
              <div className="mb-4">
                <h2 className="text-lg font-bold">
                  Detailed Results
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Review identifier validity and available registry information.
                </p>
              </div>

              <div className="hidden md:block">
                <ResultsTable results={results} />
              </div>

              <div className="grid gap-3 md:hidden">
                {results.map((result, index) => (
                  <ResultCard
                    key={`${result.normalizedInput}-${index}`}
                    result={result}
                  />
                ))}
              </div>
            </section>
          </>
        )}

        <section className="rounded-xl border border-blue-100 bg-blue-50 p-4">
          <div className="flex items-start gap-3">
            <Info
              className="mt-0.5 shrink-0 text-blue-600"
              size={19}
            />

            <div>
              <h3 className="text-sm font-semibold text-blue-900">
                Verification information
              </h3>

              <p className="mt-1 text-xs leading-5 text-blue-800 sm:text-sm">
                CIN and LLPIN verification are based on exact matches
                in the imported MCA Company and LLP Master Data.
                A missing match means the record was not found in
                the imported dataset; it does not conclusively
                establish that the entity does not exist.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white px-4 py-6 text-center">
        <p className="text-xs text-slate-500">
          CIN & LLPIN Checker · Built for Filesure
        </p>
      </footer>
    </div>
  );
}

export default App;
