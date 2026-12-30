import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { refreshToken } from './utils/SessionUtils';
import AuditActivity from './AuditActivity';

jest.mock('./utils/SessionUtils', () => ({
  refreshToken: jest.fn(),
  redirectToLogin: jest.fn()
}));

describe('AuditActivity', () => {
  const originalFetch = global.fetch;
  const pageResponse = {
    content: [],
    number: 0,
    size: 25,
    totalElements: 0,
    totalPages: 0
  };

  afterEach(() => {
    global.fetch = originalFetch;
    sessionStorage.clear();
    jest.clearAllMocks();
  });

  it('uses the session cookie without sending a bearer token', async () => {
    sessionStorage.setItem('ID_TOKEN', 'google-id-token');
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue(pageResponse)
    });
    global.fetch = fetchMock;

    render(<AuditActivity userRole="ADMIN" />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
      '/home/audit/events?page=0&size=25',
      expect.objectContaining({ credentials: 'same-origin' })
    ));
    expect(fetchMock.mock.calls[0][1].headers.get('Authorization')).toBeNull();
  });

  it('refreshes the Home Stack session and retries after an expired session response', async () => {
    refreshToken.mockReturnValue(true);
    const fetchMock = jest.fn()
      .mockResolvedValueOnce({ status: 401, ok: false })
      .mockResolvedValueOnce({
        ok: true,
        json: jest.fn().mockResolvedValue(pageResponse)
      });
    global.fetch = fetchMock;

    render(<AuditActivity userRole="ADMIN" />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(refreshToken).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[1][1].credentials).toBe('same-origin');
    expect(fetchMock.mock.calls[1][1].headers.get('Authorization')).toBeNull();
  });

  it('applies every field filter and requests the next page with the session cookie', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        ...pageResponse,
        totalElements: 26,
        totalPages: 2
      })
    });
    global.fetch = fetchMock;

    render(<AuditActivity userRole="ADMIN" />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    expect(screen.getByRole('heading', { name: 'Audit Activity' })).toBeInTheDocument();
    const auditTable = screen.getByRole('table');
    const recordsCard = auditTable.closest('.audit-records-card');
    expect(auditTable.closest('.audit-table-panel')).toBeInTheDocument();
    expect(recordsCard).toHaveClass('teal', 'lighten-4');
    expect(screen.getByLabelText('Actor filter').closest('.audit-records-card')).toBeNull();
    expect(screen.queryByLabelText('Time from filter')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Actor filter').parentElement).toHaveClass('col-xxl');
    expect(screen.getByRole('button', { name: 'Apply filters' }).compareDocumentPosition(screen.getByRole('table')))
      .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getByRole('button', { name: 'Reset filters' }).compareDocumentPosition(screen.getByRole('table')))
      .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    fireEvent.change(screen.getByLabelText('Actor filter'), { target: { value: 'alice@example.test' } });
    fireEvent.change(screen.getByLabelText('Category filter'), { target: { value: 'LOGIN' } });
    fireEvent.change(screen.getByLabelText('Action filter'), { target: { value: 'signed in' } });
    fireEvent.change(screen.getByLabelText('Service filter'), { target: { value: 'home-auth-service' } });
    fireEvent.change(screen.getByLabelText('Method filter'), { target: { value: 'POST' } });
    fireEvent.change(screen.getByLabelText('Route filter'), { target: { value: '/token/exchange' } });
    fireEvent.change(screen.getByLabelText('Outcome filter'), { target: { value: 'SUCCESS' } });
    fireEvent.change(screen.getByLabelText('Status code filter'), { target: { value: '200' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    const filteredUrl = new URL(fetchMock.mock.calls[1][0], 'https://dashboard.test');
    expect(filteredUrl.searchParams.get('page')).toBe('0');
    expect(filteredUrl.searchParams.get('size')).toBe('25');
    expect(filteredUrl.searchParams.has('from')).toBe(false);
    expect(filteredUrl.searchParams.has('to')).toBe(false);
    expect(filteredUrl.searchParams.get('actor')).toBe('alice@example.test');
    expect(filteredUrl.searchParams.get('category')).toBe('LOGIN');
    expect(filteredUrl.searchParams.get('action')).toBe('signed in');
    expect(filteredUrl.searchParams.get('source')).toBe('home-auth-service');
    expect(filteredUrl.searchParams.get('httpMethod')).toBe('POST');
    expect(filteredUrl.searchParams.get('requestPath')).toBe('/token/exchange');
    expect(filteredUrl.searchParams.get('outcome')).toBe('SUCCESS');
    expect(filteredUrl.searchParams.get('statusCode')).toBe('200');

    await screen.findByRole('button', { name: 'Next page' });
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    const nextPageUrl = new URL(fetchMock.mock.calls[2][0], 'https://dashboard.test');
    expect(nextPageUrl.searchParams.get('page')).toBe('1');
    expect(nextPageUrl.searchParams.get('actor')).toBe('alice@example.test');
    expect(fetchMock.mock.calls[2][1].credentials).toBe('same-origin');
  });

  it('does not request audit events for non-admin users', () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock;

    render(<AuditActivity userRole="USER" />);

    expect(fetchMock).not.toHaveBeenCalled();
  });
});