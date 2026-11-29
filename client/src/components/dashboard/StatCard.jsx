
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color = "blue",
  trend,
  trendType = "up",
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    red: "bg-red-50 text-red-600",
    amber: "bg-amber-50 text-amber-600",
    green: "bg-green-50 text-green-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md">

      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <h3 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {value ?? "—"}
          </h3>
        </div>

        <div className={`rounded-xl p-3 ${colors[color] || colors.blue}`}>
          {Icon && <Icon size={21} />}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between">
        <p className="text-xs text-slate-400">
          {description}
        </p>

        {trend && (
          <span
            className={`flex items-center gap-1 text-xs font-semibold ${
              trendType === "up" ? "text-green-600" : "text-red-600"
            }`}
          >
            {trendType === "up" ? (
              <ArrowUpRight size={14} />
            ) : (
              <ArrowDownRight size={14} />
            )}

            {trend}
          </span>
        )}
      </div>

    </div>
  );
}

export default StatCard;
