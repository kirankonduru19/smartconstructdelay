import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Lightbulb, AlertTriangle, ChevronDown, Filter,
  RefreshCw, ExternalLink, TrendingUp, Info,
} from 'lucide-react';
import { predictionService } from '../../services/predictionService';
import { projectService } from '../../services/projectService';
import MainLayout from '../../layouts/MainLayout';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage/ErrorMessage';
import RecommendationCard from '../../components/RecommendationCard/RecommendationCard';
import { formatDateTime, getRiskClass } from '../../utils/helpers';
import '../../styles/cards.css';
import '../../styles/tables.css';
import './Recommendations.css';

const PRIORITY_OPTIONS = ['', 'High', 'Medium', 'Low'];

/* ── small stat pill ─────────────────────────────────────────── */
const CountPill = ({ label, count, color }) => (
  <div className="rec-count-pill" style={{ '--pill-color': color }}>
    <span className="rec-count-pill-num">{count}</span>
    <span className="rec-count-pill-label">{label}</span>
  </div>
);

/* ── empty state ─────────────────────────────────────────────── */
const Empty = ({ filtered }) => (
  <div className="rec-empty">
    <Lightbulb size={40} className="rec-empty-icon" />
    <p className="rec-empty-title">
      {filtered ? 'No recommendations match the current filters.' : 'No recommendations yet.'}
    </p>
    <p className="rec-empty-sub">
      {filtered
        ? 'Try clearing the filters to see all recommendations.'
        : 'Run a prediction first — recommendations are generated automatically based on your project signals.'}
    </p>
    {!filtered && (
      <Link to="/prediction" className="btn btn-primary" style={{ marginTop: 16 }}>
        Run a Prediction
      </Link>
    )}
  </div>
);

/* ── why-is-this-happening explanation panel ─────────────────── */
const WhyPanel = ({ open, onToggle }) => (
  <div className="rec-why-panel">
    <button className="rec-why-toggle" onClick={onToggle} aria-expanded={open}>
      <Info size={15} />
      Why are these recommendations being generated?
      <ChevronDown size={14} className={`rec-why-chevron ${open ? 'open' : ''}`} />
    </button>
    {open && (
      <div className="rec-why-body">
        <p>
          Every time a prediction is run, SmartConstruct analyses 19 project signals—including time
          and cost deviation, material shortages, safety incidents, equipment status and performance
          score—against threshold rules.  When a signal exceeds its threshold the system creates a
          targeted recommendation that explains the problem, what action to take, why it matters,
          and what benefit you can expect.
        </p>
        <ul>
          <li><strong>High priority</strong> — requires urgent action (within 24–48 h)</li>
          <li><strong>Medium priority</strong> — should be addressed within the week</li>
          <li><strong>Low priority</strong> — monitor and schedule proactively</li>
        </ul>
        <p>
          Recommendations are ranked by priority and then by prediction date so the most critical
          and most recent always appear first.  Clicking <em>View Prediction</em> takes you to the
          full detail for that run including feature importances and ML outputs.
        </p>
      </div>
    )}
  </div>
);

/* ── main page ───────────────────────────────────────────────── */
const Recommendations = () => {
  const [recommendations, setRecommendations] = useState([]);
  const [counts, setCounts] = useState({ High: 0, Medium: 0, Low: 0 });
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [projects, setProjects] = useState([]);
  const [projectFilter, setProjectFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [whyOpen, setWhyOpen] = useState(false);

  const fetchRecommendations = useCallback(async (pg = 1, proj = projectFilter, pri = priorityFilter) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: pg, limit: 20 };
      if (proj) params.projectId = proj;
      if (pri) params.priority = pri;
      const res = await predictionService.getRecommendations(params);
      setRecommendations(res.data.recommendations);
      setCounts(res.data.counts);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(err.message || 'Failed to load recommendations.');
    } finally {
      setLoading(false);
    }
  }, [projectFilter, priorityFilter]);

  useEffect(() => {
    projectService.getAll({ limit: 100 }).then(res => setProjects(res.data.projects || [])).catch(() => {});
    fetchRecommendations(1);
  }, []);

  const handleProjectFilter = (e) => {
    setProjectFilter(e.target.value);
    setPage(1);
    fetchRecommendations(1, e.target.value, priorityFilter);
  };

  const handlePriorityFilter = (e) => {
    setPriorityFilter(e.target.value);
    setPage(1);
    fetchRecommendations(1, projectFilter, e.target.value);
  };

  const handlePage = (pg) => {
    setPage(pg);
    fetchRecommendations(pg);
  };

  const handleRefresh = () => {
    setPage(1);
    fetchRecommendations(1);
  };

  const isFiltered = !!(projectFilter || priorityFilter);

  return (
    <MainLayout>
      {/* ── Page Header ────────────────────────────────────────── */}
      <div className="page-header">
        <div>
          <h1>Recommendations</h1>
          <p>
            Actionable steps automatically generated from your delay predictions to help prevent
            and mitigate construction delays.
          </p>
        </div>
        <button className="btn btn-secondary icon-btn" onClick={handleRefresh} title="Refresh">
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* ── Summary Pills ──────────────────────────────────────── */}
      <div className="rec-counts-row">
        <CountPill label="High Priority"   count={counts.High}   color="var(--danger-color)" />
        <CountPill label="Medium Priority" count={counts.Medium} color="var(--warning-color)" />
        <CountPill label="Low Priority"    count={counts.Low}    color="var(--success-color)" />
        <div className="rec-count-pill" style={{ '--pill-color': 'var(--text-muted)' }}>
          <span className="rec-count-pill-num">{pagination.total}</span>
          <span className="rec-count-pill-label">Total</span>
        </div>
      </div>

      {/* ── Why Panel ──────────────────────────────────────────── */}
      <WhyPanel open={whyOpen} onToggle={() => setWhyOpen(o => !o)} />

      {/* ── Filters ────────────────────────────────────────────── */}
      <div className="rec-filters">
        <div className="filter-wrap">
          <Filter size={14} className="filter-icon" />
          <div className="form-select-wrapper" style={{ minWidth: 200 }}>
            <select className="form-select" value={priorityFilter} onChange={handlePriorityFilter}>
              <option value="">All Priorities</option>
              {PRIORITY_OPTIONS.filter(Boolean).map(p => (
                <option key={p} value={p}>{p} Priority</option>
              ))}
            </select>
            <ChevronDown size={14} className="select-arrow" />
          </div>
        </div>

        {projects.length > 0 && (
          <div className="filter-wrap">
            <div className="form-select-wrapper" style={{ minWidth: 220 }}>
              <select className="form-select" value={projectFilter} onChange={handleProjectFilter}>
                <option value="">All Projects</option>
                {projects.map(p => (
                  <option key={p._id} value={p._id}>{p.projectName}</option>
                ))}
              </select>
              <ChevronDown size={14} className="select-arrow" />
            </div>
          </div>
        )}

        {isFiltered && (
          <button
            className="btn btn-ghost"
            onClick={() => {
              setProjectFilter('');
              setPriorityFilter('');
              setPage(1);
              fetchRecommendations(1, '', '');
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {/* ── Content ────────────────────────────────────────────── */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
          <LoadingSpinner size="lg" text="Loading recommendations…" />
        </div>
      ) : error ? (
        <ErrorMessage message={error} />
      ) : recommendations.length === 0 ? (
        <Empty filtered={isFiltered} />
      ) : (
        <>
          <div className="rec-list">
            {recommendations.map((rec, i) => (
              <div key={`${rec.predictionId}-${i}`} className="rec-item-wrap">
                {/* context strip above each card */}
                <div className="rec-item-context">
                  <span className={`badge badge-risk-${getRiskClass(rec.riskLevel)}`}>
                    {rec.riskLevel} Risk
                  </span>
                  <span className="rec-item-project">
                    {rec.projectName || 'Unknown Project'}
                  </span>
                  <span className="rec-item-date">
                    {formatDateTime(rec.predictionDate)}
                  </span>
                  <span className={`rec-delay-tag ${rec.delayPrediction === 'Delay' ? 'delay' : 'no-delay'}`}>
                    {rec.delayPrediction === 'Delay'
                      ? `⚠ Delay predicted (${rec.delayProbability}%)`
                      : `✓ No delay (${rec.delayProbability}%)`}
                  </span>
                  <Link
                    to={`/predictions/${rec.predictionId}`}
                    className="rec-view-link"
                    title="View full prediction"
                  >
                    <ExternalLink size={12} /> View Prediction
                  </Link>
                </div>

                <RecommendationCard
                  recommendation={{
                    priority: rec.priority,
                    issue: rec.issue,
                    action: rec.action,
                    reason: rec.reason,
                    expectedBenefit: rec.expectedBenefit,
                  }}
                  index={undefined}
                />
              </div>
            ))}
          </div>

          {/* ── Pagination ─────────────────────────────────────── */}
          {pagination.pages > 1 && (
            <div className="pagination-row">
              <button
                className="btn btn-secondary"
                disabled={page === 1}
                onClick={() => handlePage(page - 1)}
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {page} of {pagination.pages} · {pagination.total} recommendations
              </span>
              <button
                className="btn btn-secondary"
                disabled={page === pagination.pages}
                onClick={() => handlePage(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* ── Footer note ────────────────────────────────────────── */}
      <div className="rec-footer-note">
        <TrendingUp size={13} />
        Recommendations are generated from the latest 100 predictions and do not guarantee delay
        elimination. Use them as a decision-support tool alongside site expertise.
      </div>
    </MainLayout>
  );
};

export default Recommendations;
