
import {
  LayoutDashboard,
  Users,
  ChartNoAxesCombined,
  Workflow,
  Plug,
  Bell,
  Settings,
  Zap,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
} from "lucide-react";

import { NavLink } from "react-router-dom";

const navigation = [
  {
    title: "WORKSPACE",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, path: "/" },
      { label: "Leads", icon: Users, path: "/leads" },
      { label: "Follow-ups", icon: ClipboardList, path: "/follow-ups" },
      { label: "Analytics", icon: ChartNoAxesCombined, path: "/analytics" },
    ],
  },
  {
    title: "AUTOMATION",
    items: [
      { label: "Workflows", icon: Workflow, path: "/automation" },
      { label: "Integrations", icon: Plug, path: "/integrations" },
      { label: "Notifications", icon: Bell, path: "/notifications" },
    ],
  },
];

function Sidebar({ collapsed = false, onToggle }) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-200 bg-white transition-all duration-300 ${
        collapsed ? "w-20" : "w-64"
      }`}
    >
      {/* Logo */}
      <div className="flex h-20 items-center justify-between border-b border-slate-100 px-5">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-200">
            <Zap size={22} />
          </div>

          {!collapsed && (
            <div className="whitespace-nowrap">
              <h1 className="text-lg font-bold text-slate-900">
                NexaFlow AI
              </h1>
              <p className="text-xs text-slate-400">
                Lead Intelligence
              </p>
            </div>
          )}
        </div>

        <button
          onClick={onToggle}
          className="absolute -right-3 top-24 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm hover:bg-slate-50"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight size={15} />
          ) : (
            <ChevronLeft size={15} />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-8 overflow-y-auto px-3 py-7">
        {navigation.map((section) => (
          <div key={section.title}>
            {!collapsed && (
              <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.15em] text-slate-400">
                {section.title}
              </p>
            )}

            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === "/"}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                        isActive
                          ? "bg-blue-50 text-blue-700"
                          : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                      }`
                    }
                  >
                    <Icon size={19} className="shrink-0" />

                    {!collapsed && (
                      <span className="whitespace-nowrap">
                        {item.label}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Settings */}
      <div className="border-t border-slate-100 p-3">
        <NavLink
          to="/settings"
          title={collapsed ? "Settings" : undefined}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
              isActive
                ? "bg-blue-50 text-blue-700"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            }`
          }
        >
          <Settings size={19} />
          {!collapsed && "Settings"}
        </NavLink>

        {!collapsed && (
          <div className="mt-3 rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              <span className="text-xs font-semibold text-slate-700">
                Automation active
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Your lead processing system is ready.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}

export default Sidebar;
