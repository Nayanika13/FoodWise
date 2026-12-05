
import { useCallback, useEffect, useState } from "react";
import {
  Search, RefreshCw, Users, UserCheck, UserX,
  ShieldCheck, ChevronLeft, ChevronRight, X,
  AlertTriangle
} from "lucide-react";

import {
  Badge, Button, Card, Input, PageHeader
} from "./components/UI";

import "./UserManagement.css";
import { API_ROOT } from "./api";

const API = `${API_ROOT}/admin`;

function getToken() {
  return sessionStorage.getItem("foodwiseToken");
}

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1
  });

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [selectedUser, setSelectedUser] = useState(null);
  const [nextStatus, setNextStatus] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchUsers = useCallback(async (page = 1) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20"
      });

      if (search.trim()) params.set("search", search.trim());
      if (role) params.set("role", role);
      if (status) params.set("status", status);

      const response = await fetch(
        `${API}/users?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${getToken()}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load accounts");
      }

      setUsers(data.users || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [search, role, status]);

  useEffect(() => {
    fetchUsers(1);
  }, [fetchUsers]);

  const activeCount = users.filter(
    user => (user.accountStatus || "active") === "active"
  ).length;

  const suspendedCount = users.filter(
    user => user.accountStatus === "suspended"
  ).length;

  function openStatusDialog(user) {
    setSelectedUser(user);
    setNextStatus(
      user.accountStatus === "suspended" ? "active" : "suspended"
    );
    setReason("");
    setNotice("");
  }

  async function updateStatus() {
    if (!selectedUser || !reason.trim() || saving) return;

    setSaving(true);
    setError("");

    try {
      const response = await fetch(
        `${API}/users/${selectedUser._id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getToken()}`
          },
          body: JSON.stringify({
            status: nextStatus,
            reason: reason.trim()
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not update account");
      }

      setSelectedUser(null);
      setReason("");
      setNotice(data.message || "Account updated successfully");

      await fetchUsers(pagination.page);
    } catch (err) {
      setError(err.message || "Could not update account");
    } finally {
      setSaving(false);
    }
  }

  function formatDate(date) {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  return (
    <div className="um-page">
      <PageHeader
        eyebrow="PLATFORM ADMINISTRATION"
        title="User Management"
        description="Manage institution accounts, access status and platform participation."
      />

      <div className="um-overview">
        <Card className="um-stat">
          <span className="um-stat-icon"><Users size={21} /></span>
          <span className="um-stat-label">Total accounts</span>
          <strong>{pagination.total}</strong>
          <small>Across all pages</small>
        </Card>

        <Card className="um-stat">
          <span className="um-stat-icon um-stat-icon--success">
            <UserCheck size={21} />
          </span>
          <span className="um-stat-label">Active on this page</span>
          <strong>{activeCount}</strong>
          <small>Current page only</small>
        </Card>

        <Card className="um-stat">
          <span className="um-stat-icon um-stat-icon--warning">
            <UserX size={21} />
          </span>
          <span className="um-stat-label">Suspended on this page</span>
          <strong>{suspendedCount}</strong>
          <small>Current page only</small>
        </Card>
      </div>

      {notice && (
        <div className="um-notice" role="status">
          <ShieldCheck size={18} />
          {notice}
          <button onClick={() => setNotice("")} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="um-error" role="alert">
          <AlertTriangle size={18} />
          {error}
          <button onClick={() => setError("")} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      <Card className="um-directory">
        <div className="um-directory-heading">
          <div>
            <h2>Institution directory</h2>
            <p>Search and manage registered FoodWise institutions.</p>
          </div>

          <Button
            variant="secondary"
            onClick={() => fetchUsers(pagination.page)}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </Button>
        </div>

        <div className="um-filters">
          <div className="um-search">
            <Search size={18} />
            <input
              aria-label="Search institutions"
              placeholder="Search institution or email..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>

          <select
            aria-label="Filter by role"
            value={role}
            onChange={event => setRole(event.target.value)}
          >
            <option value="">All roles</option>
            <option value="Provider">Provider</option>
            <option value="Retailer">Retailer</option>
            <option value="NGO">NGO</option>
            <option value="Admin">Admin</option>
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={event => setStatus(event.target.value)}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        <div className="um-table-wrap">
          <table className="um-table">
            <thead>
              <tr>
                <th>Institution</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="um-empty">
                    Loading institution accounts...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="5" className="um-empty">
                    No matching accounts found.
                  </td>
                </tr>
              ) : (
                users.map(user => {
                  const currentStatus =
                    user.accountStatus || "active";

                  return (
                    <tr key={user._id}>
                      <td>
                        <div className="um-institution">
                          <strong>{user.institutionName}</strong>
                          <span>{user.email}</span>
                        </div>
                      </td>

                      <td>
                        <span className="um-role">
                          {user.role}
                        </span>
                      </td>

                      <td>{formatDate(user.createdAt)}</td>

                      <td>
                        <Badge
                          tone={
                            currentStatus === "active"
                              ? "success"
                              : "warning"
                          }
                        >
                          {currentStatus}
                        </Badge>
                      </td>

                      <td>
                        {user.role === "Admin" ? (
                          <span className="um-protected">
                            <ShieldCheck size={15} />
                            Protected
                          </span>
                        ) : (
                          <Button
                            variant="secondary"
                            className={
                              currentStatus === "suspended"
                                ? "um-action-reactivate"
                                : "um-action-suspend"
                            }
                            onClick={() => openStatusDialog(user)}
                          >
                            {currentStatus === "suspended"
                              ? "Reactivate"
                              : "Suspend"}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="um-pagination">
          <span>
            Showing {users.length ? (pagination.page - 1) * pagination.limit + 1 : 0}
            {"–"}
            {(pagination.page - 1) * pagination.limit + users.length}
            {" of "}
            {pagination.total}
          </span>

          <div>
            <Button
              variant="secondary"
              disabled={loading || pagination.page <= 1}
              onClick={() => fetchUsers(pagination.page - 1)}
            >
              <ChevronLeft size={17} />
              Previous
            </Button>

            <span className="um-page-number">
              {pagination.page} / {Math.max(1, pagination.totalPages)}
            </span>

            <Button
              variant="secondary"
              disabled={
                loading || pagination.page >= pagination.totalPages
              }
              onClick={() => fetchUsers(pagination.page + 1)}
            >
              Next
              <ChevronRight size={17} />
            </Button>
          </div>
        </div>
      </Card>

      {selectedUser && (
        <div
          className="um-modal-backdrop"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget && !saving) {
              setSelectedUser(null);
            }
          }}
        >
          <section
            className="um-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="um-modal-title"
          >
            <div className="um-modal-heading">
              <span className="um-modal-icon">
                <AlertTriangle size={22} />
              </span>

              <button
                onClick={() => !saving && setSelectedUser(null)}
                aria-label="Close dialog"
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <h2 id="um-modal-title">
              {nextStatus === "suspended"
                ? "Suspend institution?"
                : "Reactivate institution?"}
            </h2>

            <p>
              You are about to{" "}
              <strong>{nextStatus}</strong>{" "}
              <strong>{selectedUser.institutionName}</strong>.
            </p>

            <div className="um-warning">
              {nextStatus === "suspended"
                ? "This account will lose access to protected FoodWise features and will not be able to log in."
                : "This account will regain access to FoodWise protected features."}
            </div>

            <label htmlFor="um-reason">Reason for this action</label>
            <textarea
              id="um-reason"
              rows="4"
              maxLength="500"
              placeholder="Enter a clear administrative reason..."
              value={reason}
              onChange={event => setReason(event.target.value)}
              disabled={saving}
            />

            <span className="um-character-count">
              {reason.length}/500 characters
            </span>

            <div className="um-modal-actions">
              <Button
                variant="secondary"
                onClick={() => setSelectedUser(null)}
                disabled={saving}
              >
                Cancel
              </Button>

              <Button
                onClick={updateStatus}
                disabled={!reason.trim() || saving}
              >
                {saving
                  ? "Saving..."
                  : nextStatus === "suspended"
                    ? "Confirm suspension"
                    : "Confirm reactivation"}
              </Button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
