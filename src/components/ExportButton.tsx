
import { Download } from "lucide-react";
import type { ValidationResult } from "../types";
import { exportResultsToCSV } from "../utils/exportCSV";

interface ExportButtonProps {
  results: ValidationResult[];
}

export default function ExportButton({ results }: ExportButtonProps) {
  return (
    <button
      type="button"
      onClick={() => exportResultsToCSV(results)}
      disabled={results.length === 0}
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Download size={16} />
      Export CSV
    </button>
  );
}
