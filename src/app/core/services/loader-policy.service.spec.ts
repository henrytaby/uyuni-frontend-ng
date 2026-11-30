import { HttpContext, HttpHeaders, HttpRequest } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

import { skipGlobalLoader, withLoaderKind } from '@core/interceptors/http-context.tokens';

import { LoaderPolicyService } from './loader-policy.service';

describe('LoaderPolicyService', () => {
  let service: LoaderPolicyService;

  const createRequest = (
    method: string,
    url: string,
    context: HttpContext = new HttpContext(),
    headers: HttpHeaders = new HttpHeaders()
  ): HttpRequest<unknown> => new HttpRequest<unknown>(method, url, null, { context, headers });

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [LoaderPolicyService] });
    service = TestBed.inject(LoaderPolicyService);
  });

  it('should classify GET requests as reads', () => {
    expect(service.resolve(createRequest('GET', '/api/commerce/products'))).toBe('read');
  });

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('should classify %s requests as writes', method => {
    expect(service.resolve(createRequest(method, '/api/commerce/products'))).toBe('write');
  });

  it('should skip when SKIP_GLOBAL_LOADER context token is set', () => {
    const request = createRequest('GET', '/api/data', skipGlobalLoader());
    expect(service.resolve(request)).toBeNull();
  });

  it('should honor an explicit LOADER_KIND override', () => {
    const request = createRequest('POST', '/api/reports', withLoaderKind('read'));
    expect(service.resolve(request)).toBe('read');
  });

  it('should skip static assets', () => {
    expect(service.resolve(createRequest('GET', '/assets/images/logo.png'))).toBeNull();
    expect(service.resolve(createRequest('GET', 'https://cdn.example.com/theme.svg?v=2'))).toBeNull();
  });

  it('should classify calls by method and leave opt-outs to HttpContext', () => {
    expect(service.resolve(createRequest('POST', '/api/commerce/assistant/chat'))).toBe('write');
  });

  it('should not treat API JSON responses by URL as assets', () => {
    expect(service.resolve(createRequest('GET', '/api/commerce/products?format=json'))).toBe('read');
  });
});
