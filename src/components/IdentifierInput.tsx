
import { useMemo } from "react";
import {
  Search,
  Trash2,
  ClipboardPaste,
  FileText,
  LoaderCircle,
} from "lucide-react";

interface IdentifierInputProps {
  value: string;
  onChange: (value: string) => void;
  onValidate: () => void;
  loading?: boolean;
}

function IdentifierInput({
  value,
  onChange,
  onValidate,
  loading = false,
}: IdentifierInputProps) {

  const identifierCount = useMemo(() => {
    return value
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean).length;
  }, [value]);

  const loadExample = () => {
    onChange(
      [
        "L17110MH1973PLC019786",
        "AAA-1234",
      ].join("\n")
    );
  };

  const clearInput = () => {
    onChange("");
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!loading && identifierCount > 0) {
      onValidate();
    }
  };

  return (
    <section
      id="checker"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">

        <div>
          <div className="mb-2 flex items-center gap-2">
            <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
              <FileText size={19} />
            </div>

            <h2 className="text-lg font-bold text-slate-900">
              Enter identifiers
            </h2>
          </div>

          <p className="text-sm leading-relaxed text-slate-500">
            Paste your CINs and LLPINs below.
            Enter one identifier per line.
          </p>
        </div>

        <button
          type="button"
          onClick={loadExample}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
        >
          <ClipboardPaste size={16} />
          Try example
        </button>
      </div>

      <form onSubmit={handleSubmit}>

        <label
          htmlFor="identifier-input"
          className="mb-2 block text-sm font-semibold text-slate-700"
        >
          CIN / LLPIN numbers
        </label>

        <textarea
          id="identifier-input"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={loading}
          placeholder={
            "L17110MH1973PLC019786\nAAA-1234\n\nPaste more identifiers here..."
          }
          rows={7}
          spellCheck={false}
          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 font-mono text-sm leading-7 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <FileText size={15} />
            <span>
              {identifierCount}{" "}
              {identifierCount === 1 ? "identifier" : "identifiers"} entered
            </span>
          </div>

          <button
            type="button"
            onClick={clearInput}
            disabled={!value || loading}
            className="flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 size={14} />
            Clear all
          </button>

        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">

          <button
            type="submit"
            disabled={identifierCount === 0 || loading}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {loading ? (
              <>
                <LoaderCircle size={18} className="animate-spin" />
                Validating...
              </>
            ) : (
              <>
                <Search size={18} />
                Validate identifiers
              </>
            )}
          </button>

        </div>

      </form>

      <div className="mt-5 rounded-lg bg-slate-50 px-4 py-3">
        <p className="text-xs leading-relaxed text-slate-500">
          <strong className="text-slate-700">Tip:</strong>{" "}
          You can paste multiple identifiers at once.
          Each identifier should be on a separate line.
        </p>
      </div>

    </section>
  );
}

export default IdentifierInput;
