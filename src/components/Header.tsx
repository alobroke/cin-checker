
import {
  Building2,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";

function Header() {
  return (
    <header className="w-full border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">

        {/* Brand */}
        <a
          href="#"
          className="flex items-center gap-2.5"
          aria-label="Filesure home"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-950 text-white">
            <Building2 size={22} />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              filesure
            </h1>
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500">
              Business tools
            </p>
          </div>
        </a>

        {/* Navigation */}
        <nav className="hidden items-center gap-7 md:flex">
          <a
            href="#checker"
            className="text-sm font-medium text-slate-700 transition hover:text-blue-700"
          >
            CIN Checker
          </a>

          <a
            href="#about"
            className="text-sm font-medium text-slate-500 transition hover:text-blue-700"
          >
            About
          </a>

          <a
            href="https://filesure.in"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-900"
          >
            Filesure
            <ArrowUpRight size={15} />
          </a>
        </nav>

        {/* Trust indicator */}
        <div className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 sm:flex">
          <ShieldCheck size={16} className="text-emerald-700" />
          <span className="text-xs font-semibold text-emerald-800">
            Free validation tool
          </span>
        </div>

      </div>
    </header>
  );
}

export default Header;
