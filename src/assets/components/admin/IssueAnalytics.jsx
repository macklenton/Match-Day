
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock3,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { auth } from "../../firebase/firebase";
import API_BASE_URL from "../../../config/api";

function MetricCard({ label, value, icon: Icon, description }) {
  return (
    <div className="rounded-2xl border border-[#262E3D] bg-[#11151D] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-400">{label}</p>
        <Icon size={20} className="text-[#C6F36B]" />
      </div>
      <p className="mt-4 text-3xl font-black text-white">{value ?? 0}</p>
      {description && (
        <p className="mt-2 text-xs text-gray-500">{description}</p>
      )}
    </div>
  );
}

function BarList({ title, items, color = "bg-[#C6F36B]", emptyText }) {
  const max = Math.max(1, ...items.map((item) => Number(item.count) || 0));

  return (
    <div className="rounded-2xl border border-[#262E3D] bg-[#11151D] p-5">
      <h3 className="font-bold text-white">{title}</h3>

      {!items.length ? (
        <p className="py-10 text-center text-sm text-gray-500">
          {emptyText || "No data available yet."}
        </p>
      ) : (
        <div className="mt-6 space-y-5">
          {items.map((item) => {
            const count = Number(item.count) || 0;
            const width = (count / max) * 100;

            return (
              <div key={item.label}>
                <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                  <span className="truncate text-gray-300">{item.label}</span>
                  <span className="font-bold tabular-nums text-white">
                    {count}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#262E3D]">
                  <div
                    className={`h-full rounded-full ${color}`}
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TrendChart({ items }) {
  const max = Math.max(
    1,
    ...items.flatMap((item) => [
      Number(item.created) || 0,
      Number(item.resolved) || 0,
    ])
  );

  return (
    <div className="rounded-2xl border border-[#262E3D] bg-[#11151D] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-white">Issue activity trend</h3>
          <p className="mt-1 text-xs text-gray-500">
            Issues created and resolved by day.
          </p>
        </div>

        <div className="flex gap-4 text-xs text-gray-400">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#C6F36B]" />
            Created
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-blue-400" />
            Resolved
          </span>
        </div>
      </div>

      {!items.length ? (
        <p className="py-12 text-center text-sm text-gray-500">
          Trend data will appear when customer issues are recorded.
        </p>
      ) : (
        <div className="mt-8 flex h-52 items-end gap-2 overflow-x-auto border-b border-[#303846] pb-2">
          {items.map((item) => {
            const created = Number(item.created) || 0;
            const resolved = Number(item.resolved) || 0;

            return (
              <div
                key={item.date}
                className="flex min-w-10 flex-1 flex-col items-center justify-end gap-2"
                title={`${item.date}: ${created} created, ${resolved} resolved`}
              >
                <div className="flex h-40 w-full items-end justify-center gap-1">
                  <div
                    className="w-2/5 min-w-2 rounded-t bg-[#C6F36B]"
                    style={{ height: `${(created / max) * 100}%` }}
                  />
                  <div
                    className="w-2/5 min-w-2 rounded-t bg-blue-400"
                    style={{ height: `${(resolved / max) * 100}%` }}
                  />
                </div>
                <span className="max-w-full truncate text-[10px] text-gray-500">
                  {item.date}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function IssueAnalytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async (background = false) => {
    background ? setRefreshing(true) : setLoading(true);
    setError("");

    try {
      const user = auth.currentUser;

      if (!user) {
        throw new Error("Your admin session has expired. Please sign in again.");
      }

      const token = await user.getIdToken();

      const response = await fetch(
        `${API_BASE_URL}/api/admin/issues/analytics`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to load issue analytics.");
      }

      setAnalytics(data.analytics || data);
    } catch (err) {
      setError(err.message || "Unable to load issue analytics.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-[#262E3D] bg-[#11151D] py-20 text-sm text-gray-400">
        <Loader2 size={20} className="animate-spin text-[#C6F36B]" />
        Preparing customer issue analytics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6">
        <p className="text-sm text-red-400">{error}</p>
        <button
          type="button"
          onClick={() => loadAnalytics()}
          className="mt-4 rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-300 hover:bg-red-500/10"
        >
          Try again
        </button>
      </div>
    );
  }

  const summary = analytics?.summary || {};

  const categories = (analytics?.byCategory || []).map((item) => ({
    label: item.category || item.label || "Other",
    count: item.count,
  }));

  const priorities = (analytics?.byPriority || []).map((item) => ({
    label: item.priority || item.label || "Unspecified",
    count: item.count,
  }));

  const trend = analytics?.dailyTrend || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-lg font-bold text-white">
            Customer Issue Analytics
          </h3>
          <p className="mt-1 text-sm text-gray-400">
            Monitor customer support demand and resolution performance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadAnalytics(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#303846] px-4 py-2.5 text-sm text-gray-300 hover:border-[#C6F36B]/50 hover:text-white disabled:opacity-50"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          Refresh analytics
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total issues"
          value={summary.total}
          icon={BarChart3}
          description="All recorded customer enquiries"
        />
        <MetricCard
          label="Unresolved"
          value={summary.unresolved}
          icon={Clock3}
          description="Open and in-progress issues"
        />
        <MetricCard
          label="Resolved"
          value={summary.resolved}
          icon={CheckCircle2}
          description="Issues marked as resolved"
        />
        <MetricCard
          label="Urgent"
          value={summary.urgent}
          icon={AlertTriangle}
          description="Unresolved urgent issues"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <BarList
          title="Issues by category"
          items={categories}
        />
        <BarList
          title="Issues by priority"
          items={priorities}
          color="bg-amber-400"
        />
      </div>

      <TrendChart items={trend} />

      <p className="text-xs text-gray-500">
        Analytics are based on customer issue records returned by the server.
        They are not payment reconciliation statistics.
      </p>
    </div>
  );
}
