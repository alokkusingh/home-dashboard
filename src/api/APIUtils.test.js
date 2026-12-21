import { getHeadersNoAuthJson } from './APIUtils';

describe('API request headers', () => {
    afterEach(() => {
        sessionStorage.clear();
    });

    it('does not send a bearer token for cookie-authenticated requests', () => {
        sessionStorage.setItem('ACCESS_TOKEN', 'test-access-token');

        const headers = getHeadersNoAuthJson();

        expect(headers.has('Authorization')).toBe(false);
    });
});