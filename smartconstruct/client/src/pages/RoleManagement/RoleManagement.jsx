import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Flag,
  FolderKanban,
  RefreshCw,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { roleManagementService } from '../../services/roleManagementService';
import './RoleManagement.css';

const ASSIGNABLE_ROLES = ['user', 'manager', 'admin'];

const formatDate = (value) => (
  value ? new Date(value).toLocaleString() : '—'
);

const formatEvent = (eventType) => (
  (eventType || 'activity').replaceAll('.', ' ').replaceAll('_', ' ')
);

const RoleManagement = () => {
  const { user, logout } = useAuth();
  const isMainAdmin = Boolean(user?.isMainAdmin || user?.mainRoleManager);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [activeTab, setActiveTab] = useState('users');
  const [monitoring, setMonitoring] = useState(null);
  const [monitorLoading, setMonitorLoading] = useState(false);
  const [monitorError, setMonitorError] = useState('');
  const [projectPage, setProjectPage] = useState(1);
  const [reportTarget, setReportTarget] = useState(null);
  const [reportEventId, setReportEventId] = useState('');
  const [reportReason, setReportReason] = useState('');
  const [reportError, setReportError] = useState('');
  const [reportSaving, setReportSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await roleManagementService.getUsers({ page, limit: 25 });
      setUsers(response.data.users);
      setPages(response.data.pagination.pages || 1);
    } catch (requestError) {
      setError(requestError.message || 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  const loadMonitoring = useCallback(async () => {
    if (!isMainAdmin) return;
    setMonitorLoading(true);
    setMonitorError('');
    try {
      const response = await roleManagementService.getMonitoring({ page: projectPage, limit: 25 });
      setMonitoring(response.data);
    } catch (requestError) {
      setMonitorError(requestError.message || 'Could not load monitoring data.');
    } finally {
      setMonitorLoading(false);
    }
  }, [isMainAdmin, projectPage]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (activeTab === 'monitoring') loadMonitoring();
  }, [activeTab, loadMonitoring]);

  const updateRole = async (target, role) => {
    setSavingId(target._id);
    setError('');
    try {
      const response = await roleManagementService.updateRole(target._id, role);
      setUsers((current) => current.map((item) => item._id === target._id ? response.data.user : item));
    } catch (requestError) {
      setError(requestError.message || 'Could not update user role.');
    } finally {
      setSavingId('');
    }
  };

  const submitReport = async (event) => {
    event.preventDefault();
    if (!reportTarget || !reportReason.trim()) {
      setReportError('Add a short explanation before submitting the report.');
      return;
    }
    setReportSaving(true);
    setReportError('');
    try {
      await roleManagementService.createMisuseReport({
        targetUserId: reportTarget._id,
        reason: reportReason.trim(),
        ...(reportEventId ? { auditEventId: reportEventId } : {}),
      });
      setReportTarget(null);
      setReportEventId('');
      setReportReason('');
      await loadMonitoring();
    } catch (requestError) {
      setReportError(requestError.message || 'Could not submit the report.');
    } finally {
      setReportSaving(false);
    }
  };

  const updateReportStatus = async (report, status) => {
    try {
      const response = await roleManagementService.updateMisuseReport(report._id, status);
      setMonitoring((current) => ({
        ...current,
        reports: current.reports.map((item) => item._id === report._id ? response.data.report : item),
        summary: {
          ...current.summary,
          openReports: current.summary.openReports + (
            status === report.status
              ? 0
              : status === 'resolved' ? -1 : report.status === 'resolved' ? 1 : 0
          ),
        },
      }));
    } catch (requestError) {
      setMonitorError(requestError.message || 'Could not update report status.');
    }
  };

  return (
    <main className="role-management">
      <header className="role-management-header">
        <div className="role-management-brand">
          <div className="role-management-mark"><ShieldCheck size={22} /></div>
          <div>
            <p className="role-management-eyebrow">{isMainAdmin ? 'Main admin console' : 'Administration'}</p>
            <h1>{isMainAdmin ? 'Access & oversight' : 'User role management'}</h1>
            <p className="role-management-subtitle">
              Signed in as {user?.name} <span className="role-management-code">{user?.scdpCode || 'Account ID pending'}</span>
            </p>
          </div>
        </div>
        <button className="role-management-signout" onClick={logout}>Sign out</button>
      </header>

      {isMainAdmin && (
        <nav className="role-management-tabs" aria-label="Admin console sections">
          <button
            className={activeTab === 'users' ? 'is-active' : ''}
            onClick={() => setActiveTab('users')}
          >
            <Users size={16} /> People & roles
          </button>
          <button
            className={activeTab === 'monitoring' ? 'is-active' : ''}
            onClick={() => setActiveTab('monitoring')}
          >
            <Activity size={16} /> Monitoring & reports
          </button>
        </nav>
      )}

      {activeTab === 'users' ? (
        <section className="role-management-panel">
          <div className="role-management-section-heading">
            <div>
              <h2>People & roles</h2>
              <p>Account IDs identify users; passwords and invite tokens remain the credentials.</p>
            </div>
            <button className="role-management-refresh" onClick={loadUsers} disabled={loading}>
              <RefreshCw size={15} className={loading ? 'is-spinning' : ''} /> Refresh
            </button>
          </div>

          {error && <div className="role-management-error" role="alert">{error}</div>}
          {loading ? (
            <div className="role-management-loading">Loading accounts…</div>
          ) : (
            <>
              <div className="role-management-table-wrap">
                <table className="role-management-table">
                  <thead>
                    <tr>
                      <th>Account ID</th><th>Name</th><th>Email</th><th>Current role</th>
                      <th>Change role</th>{isMainAdmin && <th>Misuse report</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((target) => (
                      <tr key={target._id}>
                        <td><span className="role-management-code">{target.scdpCode || 'Pending'}</span></td>
                        <td>
                          <span className="role-management-person">{target.name}</span>
                          {(target.isMainAdmin || target.mainRoleManager) && <span className="role-management-main-badge">Main admin</span>}
                        </td>
                        <td>{target.email}</td>
                        <td><span className={`role-management-role role-${target.role}`}>{target.role.replaceAll('_', ' ')}</span></td>
                        <td>
                          {target._id === user?._id ? <span className="role-management-muted">Current account</span>
                            : (target.isMainAdmin || target.mainRoleManager) ? <span className="role-management-muted">Protected main admin</span> : (
                            <select
                              aria-label={`Role for ${target.name}`}
                              value={target.role}
                              disabled={savingId === target._id || target.isMainAdmin || target.mainRoleManager}
                              onChange={(event) => updateRole(target, event.target.value)}
                            >
                              {ASSIGNABLE_ROLES.map((role) => (
                                <option key={role} value={role}>{role[0].toUpperCase() + role.slice(1)}</option>
                              ))}
                            </select>
                          )}
                        </td>
                        {isMainAdmin && (
                          <td>
                            {target._id === user?._id || target.isMainAdmin || target.mainRoleManager ? (
                              <span className="role-management-muted">—</span>
                            ) : (
                              <button className="role-management-report-button" onClick={() => {
                                setReportTarget(target);
                                setReportEventId('');
                                setReportReason('');
                                setReportError('');
                              }}>
                                <Flag size={14} /> Report
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                    {users.length === 0 && <tr><td colSpan={isMainAdmin ? 6 : 5} className="role-management-empty">No accounts found.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="role-management-pagination">
                <span>Page {page} of {pages}</span>
                <div>
                  <button className="role-management-page-button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>
                    <ChevronLeft size={16} /> Previous
                  </button>
                  <button className="role-management-page-button" disabled={page >= pages || loading} onClick={() => setPage((value) => value + 1)}>
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      ) : (
        <section className="role-management-monitoring">
          {monitorError && <div className="role-management-error" role="alert">{monitorError}</div>}
          {monitorLoading && !monitoring ? (
            <div className="role-management-loading">Loading oversight data…</div>
          ) : monitoring && (
            <>
              <div className="role-management-summary">
                <article className="role-management-stat">
                  <span className="role-management-stat-icon"><Users size={18} /></span>
                  <span className="role-management-stat-label">Accounts</span>
                  <strong>{monitoring.summary.totalUsers}</strong>
                </article>
                <article className="role-management-stat">
                  <span className="role-management-stat-icon"><FolderKanban size={18} /></span>
                  <span className="role-management-stat-label">All projects</span>
                  <strong>{monitoring.summary.totalProjects}</strong>
                </article>
                <article className="role-management-stat">
                  <span className="role-management-stat-icon is-warning"><Activity size={18} /></span>
                  <span className="role-management-stat-label">Failed logins · 30 days</span>
                  <strong>{monitoring.summary.failedLoginsLast30Days}</strong>
                </article>
                <article className="role-management-stat">
                  <span className="role-management-stat-icon is-danger"><Flag size={18} /></span>
                  <span className="role-management-stat-label">Open reports</span>
                  <strong>{monitoring.summary.openReports}</strong>
                </article>
              </div>

              <section className="role-management-panel">
                <div className="role-management-section-heading">
                  <div>
                    <h2>All projects</h2>
                    <p>Projects across users, managers, and admins.</p>
                  </div>
                  <button className="role-management-refresh" onClick={loadMonitoring} disabled={monitorLoading}>
                    <RefreshCw size={15} className={monitorLoading ? 'is-spinning' : ''} /> Refresh
                  </button>
                </div>
                <div className="role-management-table-wrap">
                  <table className="role-management-table">
                    <thead><tr><th>Project</th><th>Owner</th><th>Owner ID</th><th>Status</th><th>Progress</th><th>Updated</th></tr></thead>
                    <tbody>
                      {monitoring.projects.map((project) => (
                        <tr key={project._id}>
                          <td>
                            <span className="role-management-person">{project.projectName}</span>
                            {project.location && <span className="role-management-project-location">{project.location}</span>}
                          </td>
                          <td>{project.userId?.name || 'Deleted account'}</td>
                          <td><span className="role-management-code">{project.userId?.scdpCode || '—'}</span></td>
                          <td><span className="role-management-role">{project.status}</span></td>
                          <td>
                            <div className="role-management-progress"><span style={{ width: `${project.progress || 0}%` }} /></div>
                            <small>{project.progress || 0}%</small>
                          </td>
                          <td>{formatDate(project.updatedAt)}</td>
                        </tr>
                      ))}
                      {monitoring.projects.length === 0 && <tr><td colSpan="6" className="role-management-empty">No projects yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
                <div className="role-management-pagination">
                  <span>Page {monitoring.projectPagination.page} of {Math.max(monitoring.projectPagination.pages, 1)}</span>
                  <div>
                    <button className="role-management-page-button" disabled={projectPage <= 1 || monitorLoading} onClick={() => setProjectPage((value) => value - 1)}>
                      <ChevronLeft size={16} /> Previous
                    </button>
                    <button className="role-management-page-button" disabled={projectPage >= monitoring.projectPagination.pages || monitorLoading} onClick={() => setProjectPage((value) => value + 1)}>
                      Next <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </section>

              <section className="role-management-panel">
                <div className="role-management-section-heading">
                  <div>
                    <h2>Login & account activity</h2>
                    <p>Successful and failed logins, role changes, project changes, and reports.</p>
                  </div>
                </div>
                <div className="role-management-activity-list">
                  {monitoring.recentActivity.map((item) => {
                    const person = item.targetUser || item.actorUser;
                    const eventLabel = formatEvent(item.eventType);
                    const accountCode = person?.scdpCode || item.targetCode || item.actorCode;
                    return (
                      <article className="role-management-activity" key={item._id}>
                        <span className={`role-management-activity-dot ${item.eventType === 'login.failed' ? 'is-warning' : ''}`} />
                        <div className="role-management-activity-copy">
                          <strong>{eventLabel}</strong>
                          <span>{person?.name || item.targetEmail || item.actorEmail || 'Unknown account'} {accountCode && <b>{accountCode}</b>}</span>
                          {item.projectName && <span>Project: {item.projectName}</span>}
                          {item.details?.from && <span>Role: {item.details.from} to {item.details.to}</span>}
                          {item.details?.reason && <span>Reason: {item.details.reason.replaceAll('_', ' ')}</span>}
                          {item.ipAddress && <span>IP address: {item.ipAddress}</span>}
                          {person?._id && person._id !== user?._id && person.scdpCode !== 'scdp-1000' && item.eventType !== 'user.deleted' && (
                            <button className="role-management-report-button" onClick={() => {
                              setReportTarget(person);
                              setReportEventId(item._id);
                              setReportReason('');
                              setReportError('');
                            }}>
                              <Flag size={13} /> Report this activity
                            </button>
                          )}
                        </div>
                        <time>{formatDate(item.createdAt)}</time>
                      </article>
                    );
                  })}
                  {monitoring.recentActivity.length === 0 && <p className="role-management-empty">No account activity recorded yet.</p>}
                </div>
              </section>

              <section className="role-management-panel">
                <div className="role-management-section-heading">
                  <div>
                    <h2>Misuse reports</h2>
                    <p>Document concerns, assign a review state, and retain an audit trail.</p>
                  </div>
                </div>
                <div className="role-management-table-wrap">
                  <table className="role-management-table">
                    <thead><tr><th>Reported account</th><th>Report details</th><th>Reported by</th><th>Submitted</th><th>Status</th></tr></thead>
                    <tbody>
                      {monitoring.reports.map((report) => (
                        <tr key={report._id}>
                          <td>
                            <span className="role-management-person">{report.targetUser?.name || 'Deleted account'}</span>
                            <span className="role-management-project-location">{report.targetUser?.scdpCode || report.targetUser?.email || 'Account unavailable'}</span>
                          </td>
                          <td className="role-management-report-reason">{report.reason}</td>
                          <td>{report.reportedBy?.name || 'Main admin'} <span className="role-management-project-location">{report.reportedBy?.scdpCode}</span></td>
                          <td>{formatDate(report.createdAt)}</td>
                          <td>
                            <select
                              aria-label={`Status for report on ${report.targetUser?.name || 'account'}`}
                              value={report.status}
                              onChange={(event) => updateReportStatus(report, event.target.value)}
                            >
                              <option value="open">Open</option>
                              <option value="reviewing">Reviewing</option>
                              <option value="resolved">Resolved</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                      {monitoring.reports.length === 0 && <tr><td colSpan="5" className="role-management-empty">No misuse reports have been filed.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </section>
      )}

      {reportTarget && (
        <div className="role-management-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !reportSaving) {
            setReportTarget(null);
            setReportEventId('');
          }
        }}>
          <form className="role-management-modal" onSubmit={submitReport} role="dialog" aria-modal="true" aria-labelledby="report-title">
            <div className="role-management-modal-heading">
              <div>
                <span className="role-management-eyebrow">Confidential admin report</span>
                <h2 id="report-title">Report {reportTarget.name}</h2>
                <span className="role-management-code">{reportTarget.scdpCode || 'Pending'}</span>
              </div>
              <button type="button" className="role-management-modal-close" onClick={() => {
                setReportTarget(null);
                setReportEventId('');
              }} disabled={reportSaving} aria-label="Close report form">
                <X size={18} />
              </button>
            </div>
            <label htmlFor="misuse-reason">What activity needs review?</label>
            {reportEventId && <p className="role-management-linked-event">This report will include the selected activity from the audit timeline.</p>}
            <textarea
              id="misuse-reason"
              value={reportReason}
              onChange={(event) => setReportReason(event.target.value)}
              maxLength={2000}
              rows={5}
              placeholder="Describe the observed behavior and relevant context."
              required
            />
            <span className="role-management-character-count">{reportReason.length}/2000</span>
            {reportError && <div className="role-management-error" role="alert">{reportError}</div>}
            <div className="role-management-modal-actions">
              <button type="button" className="role-management-page-button" onClick={() => {
                setReportTarget(null);
                setReportEventId('');
              }} disabled={reportSaving}>Cancel</button>
              <button type="submit" className="role-management-submit" disabled={reportSaving}>
                {reportSaving ? 'Submitting…' : 'Submit report'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
};

export default RoleManagement;
