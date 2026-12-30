import React, { useEffect, useState } from 'react';
import { Table } from 'reactstrap';
import { Card } from 'react-materialize';
import { Divider, Label, Segment } from 'semantic-ui-react';
import './css/AuditActivity.css';
import { refreshToken } from './utils/SessionUtils';

const EMPTY_FILTERS = {
  actor: '',
  category: '',
  action: '',
  source: '',
  httpMethod: '',
  requestPath: '',
  outcome: '',
  statusCode: ''
};

const PAGE_SIZE_OPTIONS = [25, 50, 100];

function AuditActivityPage({ children }) {
  return (
    <main id="cards" className="audit-page">
      <Segment raised color="brown" className="audit-panel">
        <Label as="h3" ribbon size="huge">Audit Activity</Label>
        <Divider />
        <Segment inverted color="brown">
          {children}
        </Segment>
      </Segment>
    </main>
  );
}

function buildEventsUrl(page, size, filters) {
  const params = new URLSearchParams();
  params.set('page', page);
  params.set('size', size);
  Object.entries(filters).forEach(([name, value]) => {
    if (!value) {
      return;
    }
    params.set(name, value);
  });
  return `/home/audit/events?${params.toString()}`;
}

function AuditActivity({ userRole }) {
  const [events, setEvents] = useState([]);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState('');
  const isAdmin = ['ADMIN', 'ROLE_ADMIN'].includes(String(userRole || '').trim().toUpperCase());

  useEffect(() => {
    if (!isAdmin) {
      return undefined;
    }

    let active = true;
    const headers = new Headers();
    headers.append('Accept', 'application/json');
    const url = buildEventsUrl(page, pageSize, filters);

    const fetchEvents = async () => {
      let response = await fetch(url, { headers, credentials: 'same-origin' });
      if (response.status === 401 && refreshToken()) {
        response = await fetch(url, { headers, credentials: 'same-origin' });
      }
      if (!response.ok) {
        throw new Error(response.status === 403
          ? 'Administrator access is required to view activity.'
          : 'Unable to load activity. Please sign in again or retry later.');
      }
      return response.json();
    };

    setLoading(true);
    setError('');
    fetchEvents()
      .then((data) => {
        if (active) {
          setEvents(data.content || []);
          setTotalElements(data.totalElements || 0);
          setTotalPages(data.totalPages || 0);
          setHasLoaded(true);
          setLoading(false);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isAdmin, page, pageSize, filters]);

  if (!isAdmin) {
    return <p role="alert">Administrator access is required to view activity.</p>;
  }

  if (loading && !hasLoaded) {
    return <AuditActivityPage><p>Loading activity…</p></AuditActivityPage>;
  }
  if (error) {
    return <AuditActivityPage><p role="alert">{error}</p></AuditActivityPage>;
  }

  const updateFilter = (name, value) => {
    setDraftFilters((current) => ({ ...current, [name]: value }));
  };
  const applyFilters = (event) => {
    event.preventDefault();
    setFilters({ ...draftFilters });
    setPage(0);
  };
  const clearFilters = () => {
    setDraftFilters(EMPTY_FILTERS);
    setFilters(EMPTY_FILTERS);
    setPage(0);
  };
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <AuditActivityPage>
      {loading && <p aria-live="polite">Loading activity…</p>}
      <form onSubmit={applyFilters}>
        <section className="card shadow-sm mb-3" aria-label="Activity filters">
          <div className="card-header py-1 px-2 d-flex justify-content-between align-items-center flex-wrap gap-2">
            <h6 className="mb-0">Filter activity</h6>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={clearFilters}>Reset filters</button>
              <button type="submit" className="btn btn-primary btn-sm">Apply filters</button>
            </div>
          </div>
          <div className="card-body p-2">
            <div className="row g-2">
              <div className="col-12 col-sm-6 col-lg-3 col-xxl">
                <label htmlFor="audit-filter-actor" className="visually-hidden">Actor</label>
                <input id="audit-filter-actor" aria-label="Actor filter" placeholder="Actor" className="form-control form-control-sm" value={draftFilters.actor} onChange={(event) => updateFilter('actor', event.target.value)} />
              </div>
              <div className="col-12 col-sm-6 col-lg-3 col-xxl">
                <label htmlFor="audit-filter-category" className="visually-hidden">Category</label>
                <select id="audit-filter-category" aria-label="Category filter" className="form-select form-select-sm" value={draftFilters.category} onChange={(event) => updateFilter('category', event.target.value)}>
                  <option value="">All categories</option>
                  <option value="LOGIN">Login</option>
                  <option value="API_CALL">API call</option>
                  <option value="SCHEDULED_ACTIVITY">Scheduled activity</option>
                  <option value="EMAIL_ACTIVITY">Email activity</option>
                </select>
              </div>
              <div className="col-12 col-sm-6 col-lg-3 col-xxl">
                <label htmlFor="audit-filter-action" className="visually-hidden">Activity</label>
                <input id="audit-filter-action" aria-label="Action filter" placeholder="Activity" className="form-control form-control-sm" value={draftFilters.action} onChange={(event) => updateFilter('action', event.target.value)} />
              </div>
              <div className="col-12 col-sm-6 col-lg-3 col-xxl">
                <label htmlFor="audit-filter-source" className="visually-hidden">Service</label>
                <input id="audit-filter-source" aria-label="Service filter" placeholder="Service" className="form-control form-control-sm" value={draftFilters.source} onChange={(event) => updateFilter('source', event.target.value)} />
              </div>
              <div className="col-12 col-sm-6 col-lg-3 col-xxl">
                <label htmlFor="audit-filter-method" className="visually-hidden">Method</label>
                <input id="audit-filter-method" aria-label="Method filter" placeholder="Method" className="form-control form-control-sm" value={draftFilters.httpMethod} onChange={(event) => updateFilter('httpMethod', event.target.value)} />
              </div>
              <div className="col-12 col-sm-6 col-lg-3 col-xxl">
                <label htmlFor="audit-filter-route" className="visually-hidden">Route</label>
                <input id="audit-filter-route" aria-label="Route filter" placeholder="Route" className="form-control form-control-sm" value={draftFilters.requestPath} onChange={(event) => updateFilter('requestPath', event.target.value)} />
              </div>
              <div className="col-12 col-sm-6 col-lg-3 col-xxl">
                <label htmlFor="audit-filter-outcome" className="visually-hidden">Outcome</label>
                <select id="audit-filter-outcome" aria-label="Outcome filter" className="form-select form-select-sm" value={draftFilters.outcome} onChange={(event) => updateFilter('outcome', event.target.value)}>
                  <option value="">All outcomes</option>
                  <option value="SUCCESS">Success</option>
                  <option value="FAILURE">Failure</option>
                </select>
              </div>
              <div className="col-12 col-sm-6 col-lg-3 col-xxl">
                <label htmlFor="audit-filter-status" className="visually-hidden">Status code</label>
                <input id="audit-filter-status" aria-label="Status code filter" placeholder="Status code" className="form-control form-control-sm" type="number" min="100" max="599" value={draftFilters.statusCode} onChange={(event) => updateFilter('statusCode', event.target.value)} />
              </div>
            </div>
          </div>
        </section>
      </form>
      <Card className="teal lighten-4 audit-records-card" textClassName="black-text" title="Recent Activity">
        <div className="audit-table-panel">
          <Table responsive hover striped size="sm">
            <thead>
              <tr>
                <th>Time</th>
                <th>Actor</th>
                <th>Category</th>
                <th>Activity</th>
                <th>Service</th>
                <th>Method</th>
                <th>Route</th>
                <th>Outcome</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td>{event.occurredAt ? new Date(event.occurredAt).toLocaleString() : ''}</td>
                  <td>{event.actor}</td>
                  <td>{event.category}</td>
                  <td>{event.action}</td>
                  <td>{event.source}</td>
                  <td>{event.httpMethod}</td>
                  <td>{event.requestPath}</td>
                  <td>{event.outcome}</td>
                  <td>{event.statusCode || ''}</td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr>
                  <td colSpan="9">{hasFilters ? 'No activity matches these filters.' : 'No activity recorded yet.'}</td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span>{totalElements === 0 ? '0 events' : `Page ${page + 1} of ${totalPages} · ${totalElements} events`}</span>
          <button type="button" className="btn btn-outline-secondary btn-sm" aria-label="Previous page" disabled={page === 0} onClick={() => setPage((current) => Math.max(current - 1, 0))}>Previous</button>
          <button type="button" className="btn btn-outline-secondary btn-sm" aria-label="Next page" disabled={page + 1 >= totalPages} onClick={() => setPage((current) => current + 1)}>Next</button>
          <label htmlFor="audit-page-size">Rows per page</label>
          <select id="audit-page-size" aria-label="Rows per page" className="form-select form-select-sm w-auto" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(0); }}>
            {PAGE_SIZE_OPTIONS.map((size) => <option key={size} value={size}>{size}</option>)}
          </select>
        </div>
      </Card>
    </AuditActivityPage>
  );
}

export default AuditActivity;