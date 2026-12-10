
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Loader2,
  Mail,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldAlert,
} from "lucide-react";
import { auth } from "../../firebase/firebase";
import API_BASE_URL from "../../../config/api";

const statusStyles = {
  open: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  in_progress: "border-blue-500/20 bg-blue-500/10 text-blue-400",
  resolved: "border-[#C6F36B]/20 bg-[#C6F36B]/10 text-[#C6F36B]",
};

const priorityStyles = {
  low: "text-gray-400",
  normal: "text-blue-400",
  high: "text-amber-400",
  urgent: "text-red-400",
};

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = value?.toDate
    ? value.toDate()
    : new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function StatusBadge({ status }) {
  const label = {
    open: "Open",
    in_progress: "In progress",
    resolved: "Resolved",
  }[status] || status || "Unknown";

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
        statusStyles[status] || "border-white/10 bg-white/5 text-gray-400"
      }`}
    >
      {label}
    </span>
  );
}

export default function CustomerIssues() {
  const [issues, setIssues] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyIssue, setBusyIssue] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const request = useCallback(async (endpoint, options = {}) => {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Your admin session has expired. Please sign in again.");
    }

    const token = await user.getIdToken();

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Unable to complete the request.");
    }

    return data;
  }, []);

  const loadIssues = useCallback(async (background = false) => {
    if (background) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const data = await request("/api/admin/issues");

      setIssues(
        Array.isArray(data)
          ? data
          : Array.isArray(data.issues)
            ? data.issues
            : []
      );
    } catch (err) {
      setError(err.message || "Unable to load customer issues.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [request]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const updateIssue = async (issue, changes) => {
    if (!issue?.issueId) {
      setError("This issue has no valid issue ID.");
      return;
    }

    setBusyIssue(issue.issueId);
    setError("");
    setNotice("");

    try {
      await request(
        `/api/admin/issues/${encodeURIComponent(issue.issueId)}`,
        {
          method: "PATCH",
          body: JSON.stringify(changes),
        }
      );

      await loadIssues(true);
      setNotice("Customer issue updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to update this issue.");
    } finally {
      setBusyIssue(null);
    }
  };

  const filteredIssues = useMemo(() => {
    const term = search.trim().toLowerCase();

    return issues.filter((issue) => {
      const matchesStatus =
        statusFilter === "all" || issue.status === statusFilter;

      const matchesPriority =
        priorityFilter === "all" || issue.priority === priorityFilter;

      const searchable = [
        issue.issueId,
        issue.name,
        issue.email,
        issue.subject,
        issue.category,
        issue.message,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        matchesStatus &&
        matchesPriority &&
        (!term || searchable.includes(term))
      );
    });
  }, [issues, search, statusFilter, priorityFilter]);

  const counts = useMemo(() => ({
    total: issues.length,
    open: issues.filter((item) => item.status === "open").length,
    inProgress: issues.filter((item) => item.status === "in_progress").length,
    resolved: issues.filter((item) => item.status === "resolved").length,
    urgent: issues.filter(
      (item) => item.priority === "urgent" && item.status !== "resolved"
    ).length,
  }), [issues]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Total issues", value: counts.total, icon: MessageSquare },
          { label: "Open", value: counts.open, icon: AlertCircle },
          { label: "In progress", value: counts.inProgress, icon: Clock3 },
          { label: "Resolved", value: counts.resolved, icon: CheckCircle2 },
          { label: "Urgent", value: counts.urgent, icon: ShieldAlert },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-[#262E3D] bg-[#11151D] p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-400">{item.label}</p>
                <Icon size={19} className="text-[#C6F36B]" />
              </div>
              <p className="mt-4 text-3xl font-black text-white">
                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-[#262E3D] bg-[#11151D] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">Customer issues</h3>
            <p className="mt-1 text-sm text-gray-400">
              Review customer enquiries and track their resolution.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadIssues(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#303846] px-4 py-2.5 text-sm text-gray-300 transition hover:border-[#C6F36B]/50 hover:text-white disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search issues..."
              className="w-full rounded-lg border border-[#303846] bg-[#090B10] py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-[#C6F36B]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-[#303846] bg-[#090B10] px-3 py-3 text-sm text-white outline-none focus:border-[#C6F36B]"
          >
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In progress</option>
            <option value="resolved">Resolved</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
            className="rounded-lg border border-[#303846] bg-[#090B10] px-3 py-3 text-sm text-white outline-none focus:border-[#C6F36B]"
          >
            <option value="all">All priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </p>
        )}

        {notice && (
          <p role="status" className="mt-4 rounded-lg border border-[#C6F36B]/20 bg-[#C6F36B]/10 p-3 text-sm text-[#C6F36B]">
            {notice}
          </p>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-sm text-gray-400">
            <Loader2 size={20} className="animate-spin text-[#C6F36B]" />
            Loading customer issues...
          </div>
        ) : filteredIssues.length === 0 ? (
          <div className="py-16 text-center">
            <MessageSquare size={34} className="mx-auto text-gray-600" />
            <p className="mt-4 font-semibold text-white">No issues found</p>
            <p className="mt-2 text-sm text-gray-500">
              Try changing your filters or check again later.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {filteredIssues.map((issue) => (
              <article
                key={issue.issueId}
                className="rounded-xl border border-[#303846] bg-[#090B10] p-5"
              >
                <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-white">
                        {issue.subject || "Customer enquiry"}
                      </h4>
                      <StatusBadge status={issue.status} />
                      <span className={`text-xs font-bold uppercase ${priorityStyles[issue.priority] || "text-gray-400"}`}>
                        {issue.priority || "normal"} priority
                      </span>
                    </div>

                    <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-gray-300">
                      {issue.message || "No message supplied."}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-gray-500">
                      <span>{issue.name || "Customer"}</span>
                      {issue.email && (
                        <a
                          href={`mailto:${encodeURIComponent(issue.email)}`}
                          className="inline-flex items-center gap-1 hover:text-[#C6F36B]"
                        >
                          <Mail size={13} />
                          {issue.email}
                        </a>
                      )}
                      <span>{issue.category || "Uncategorised"}</span>
                      <span>{formatDate(issue.createdAt)}</span>
                    </div>
                  </div>

                  <div className="grid w-full gap-2 sm:grid-cols-2 xl:w-52 xl:grid-cols-1">
                    <label className="text-xs text-gray-500">
                      Update status
                      <select
                        value={issue.status || "open"}
                        disabled={busyIssue === issue.issueId}
                        onChange={(event) =>
                          updateIssue(issue, { status: event.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[#303846] bg-[#11151D] px-3 py-2.5 text-sm text-white outline-none focus:border-[#C6F36B] disabled:opacity-50"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In progress</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </label>

                    <label className="text-xs text-gray-500">
                      Update priority
                      <select
                        value={issue.priority || "normal"}
                        disabled={busyIssue === issue.issueId}
                        onChange={(event) =>
                          updateIssue(issue, { priority: event.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[#303846] bg-[#11151D] px-3 py-2.5 text-sm text-white outline-none focus:border-[#C6F36B] disabled:opacity-50"
                      >
                        <option value="low">Low</option>
                        <option value="normal">Normal</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </label>

                    {busyIssue === issue.issueId && (
                      <p className="flex items-center gap-2 text-xs text-[#C6F36B] sm:col-span-2 xl:col-span-1">
                        <Loader2 size={14} className="animate-spin" />
                        Saving changes...
                      </p>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <p className="mt-5 text-xs text-gray-500">
          Showing {filteredIssues.length} of {issues.length} issues.
        </p>
      </div>
    </div>
  );
}
