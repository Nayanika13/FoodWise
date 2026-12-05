
import { useCallback, useEffect, useState } from "react";
import {
  ClipboardList,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
  AlertCircle,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import { Badge, Button, Card, PageHeader } from "./components/UI";
import "./AuditLogs.css";
import { API_ROOT } from "./api";

const API = `${API_ROOT}/admin`;

function formatDate(value) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

function ActionBadge({ action }) {
  const suspended = action === "ACCOUNT_SUSPENDED";

  return (
    <Badge tone={suspended ? "warning" : "success"}>
      {suspended ? "Account suspended" : "Account reactivated"}
    </Badge>
  );
}

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1
  });

  const [action, setAction] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchLogs = useCallback(async (page = 1, manual = false) => {
    if (manual) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const token = sessionStorage.getItem("foodwiseToken");

      const params = new URLSearchParams({
        page: String(page),
        limit: "20"
      });

      if (action) {
        params.set("action", action);
      }

      const response = await fetch(
        `${API}/audit-logs?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to load audit logs");
      }

      setLogs(result.logs || []);
      setPagination(result.pagination || {
        page,
        limit: 20,
        total: 0,
        totalPages: 1
      });
    } catch (err) {
      setError(err.message || "Could not connect to the audit service");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [action]);

  useEffect(() => {
    fetchLogs(1);
  }, [fetchLogs]);

  const filteredLogs = logs.filter((log) => {
    const term = search.trim().toLowerCase();

    if (!term) return true;

    return [
      log.actorName,
      log.targetInstitutionName,
      log.targetEmail,
      log.targetRole,
      log.action,
      log.reason
    ].some((value) => String(value || "").toLowerCase().includes(term));
  });

  const suspendedCount = logs.filter(
    (log) => log.action === "ACCOUNT_SUSPENDED"
  ).length;

  const reactivatedCount = logs.filter(
    (log) => log.action === "ACCOUNT_REACTIVATED"
  ).length;

  return (
    <div className="audit-page">
      <div className="audit-header-row">
        <PageHeader
          eyebrow="FOODWISE • ADMINISTRATION"
          title="Audit Logs"
          description="Review administrative account actions and their recorded reasons."
        />

        <Button
          variant="secondary"
          onClick={() => fetchLogs(pagination.page, true)}
          disabled={loading || refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "audit-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      <div className="audit-summary-grid">
        <Card className="audit-summary-card">
          <div className="audit-summary-icon">
            <ClipboardList size={21} />
          </div>
          <span>Total recorded actions</span>
          <strong>{pagination.total}</strong>
        </Card>

        <Card className="audit-summary-card">
          <div className="audit-summary-icon audit-warning">
            <UserX size={21} />
          </div>
          <span>Suspensions on this page</span>
          <strong>{suspendedCount}</strong>
        </Card>

        <Card className="audit-summary-card">
          <div className="audit-summary-icon audit-success">
            <UserCheck size={21} />
          </div>
          <span>Reactivations on this page</span>
          <strong>{reactivatedCount}</strong>
        </Card>
      </div>

      <Card className="audit-toolbar">
        <div className="audit-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search institution, email, reason or actor..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <label className="audit-filter">
          <span>Action type</span>
          <select
            value={action}
            onChange={(event) => setAction(event.target.value)}
          >
            <option value="">All actions</option>
            <option value="ACCOUNT_SUSPENDED">Account suspended</option>
            <option value="ACCOUNT_REACTIVATED">Account reactivated</option>
          </select>
        </label>
      </Card>

      {error && (
        <div className="audit-error" role="alert">
          <AlertCircle size={19} />
          <span>{error}</span>
          <button onClick={() => fetchLogs(pagination.page, true)}>
            Retry
          </button>
        </div>
      )}

      <Card className="audit-table-card">
        <div className="audit-table-heading">
          <div>
            <h2>Administrative activity</h2>
            <p>
              {pagination.total} recorded action(s)
            </p>
          </div>
          <ShieldCheck size={22} />
        </div>

        {loading ? (
          <div className="audit-empty">
            <RefreshCw size={23} className="audit-spin" />
            <p>Loading audit records...</p>
          </div>
        ) : filteredLogs.length > 0 ? (
          <div className="audit-table-wrap">
            <table className="audit-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Target account</th>
                  <th>Performed by</th>
                  <th>Reason</th>
                  <th>Date and time</th>
                </tr>
              </thead>

              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log._id}>
                    <td>
                      <ActionBadge action={log.action} />
                    </td>

                    <td>
                      <div className="audit-account">
                        <strong>
                          {log.targetInstitutionName || "Unknown institution"}
                        </strong>
                        <span>{log.targetEmail || "—"}</span>
                        <small>{log.targetRole || "—"}</small>
                      </div>
                    </td>

                    <td>{log.actorName || "—"}</td>

                    <td>
                      <span className="audit-reason">
                        {log.reason || "No reason recorded"}
                      </span>
                    </td>

                    <td className="audit-date">
                      {formatDate(log.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="audit-empty">
            <ClipboardList size={29} />
            <strong>No audit records found</strong>
            <p>
              {search
                ? "Try another search term."
                : "Administrative account actions will appear here."}
            </p>
          </div>
        )}

        <div className="audit-pagination">
          <span>
            Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
          </span>

          <div>
            <Button
              variant="secondary"
              disabled={loading || pagination.page <= 1}
              onClick={() => fetchLogs(pagination.page - 1)}
            >
              <ChevronLeft size={16} />
              Previous
            </Button>

            <Button
              variant="secondary"
              disabled={
                loading ||
                pagination.page >= pagination.totalPages
              }
              onClick={() => fetchLogs(pagination.page + 1)}
            >
              Next
              <ChevronRight size={16} />
            </Button>
          </div>
        </div>
      </Card>

      <p className="audit-footnote">
        Audit records provide a historical record of administrative account
        actions. They are displayed as recorded and are not editable here.
      </p>
    </div>
  );
}
