
import {
  Search,
  Menu,
  ChevronDown,
  Command,
} from "lucide-react";

import NotificationDropdown from "./NotificationDropdown";

function Header({
  onMenuClick,
  title = "Dashboard",
  description = "Monitor and manage your business leads",
}) {
  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur-xl sm:px-8">

      {/* Left Section */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={22} />
        </button>

        <div>
          <h1 className="text-lg font-bold tracking-tight text-slate-900">
            {title}
          </h1>

          <p className="hidden text-xs text-slate-400 sm:block">
            {description}
          </p>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-3 sm:gap-5">

        {/* Search */}
        <div className="relative hidden md:block">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            placeholder="Search anything..."
            className="w-52 rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-14 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 lg:w-64"
          />

          <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 text-xs text-slate-400">
            <Command size={12} />
            K
          </div>
        </div>

        {/* System Status */}
        <div className="hidden items-center gap-2 rounded-full bg-green-50 px-3 py-2 lg:flex">
          <span className="h-2 w-2 rounded-full bg-green-500" />
          <span className="text-xs font-semibold text-green-700">
            System Active
          </span>
        </div>

        {/* Notifications */}
        <NotificationDropdown />

        {/* Profile */}
        <button className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-slate-50">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
            NF
          </div>

          <div className="hidden text-left sm:block">
            <p className="text-xs font-semibold text-slate-800">
              Administrator
            </p>
            <p className="text-[10px] text-slate-400">
              Workspace Owner
            </p>
          </div>

          <ChevronDown size={15} className="hidden text-slate-400 sm:block" />
        </button>

      </div>
    </header>
  );
}

export default Header;
