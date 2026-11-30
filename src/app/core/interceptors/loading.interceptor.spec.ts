import { HttpContext, HttpHeaders, HttpRequest, HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

import { of } from 'rxjs';

import { SKIP_GLOBAL_LOADER,skipGlobalLoader } from '@core/interceptors/http-context.tokens';
import { LoadingService } from '@core/services/loading.service';

import { loadingInterceptor, SKIP_LOADER_HEADER } from './loading.interceptor';

describe('loadingInterceptor', () => {
  let trackRequest: jest.Mock;
  let releaseRequest: jest.Mock;
  let release: jest.Mock;
  let handler: jest.Mock;

  const createRequest = (
    method: string,
    url: string,
    context: HttpContext = new HttpContext(),
    headers: HttpHeaders = new HttpHeaders()
  ): HttpRequest<unknown> => new HttpRequest<unknown>(method, url, null, { context, headers });

  const run = (request: HttpRequest<unknown>): Promise<HttpRequest<unknown>> =>
    new Promise(resolve => {
      TestBed.runInInjectionContext(() => {
        loadingInterceptor(request, handler).subscribe({
          complete: () => resolve(handler.mock.calls[0][0] as HttpRequest<unknown>)
        });
      });
    });

  beforeEach(() => {
    release = jest.fn();
    trackRequest = jest.fn(() => release);
    releaseRequest = jest.fn();

    handler = jest.fn().mockReturnValue(of(new HttpResponse({ status: 200 })));

    TestBed.configureTestingModule({
      providers: [
        { provide: LoadingService, useValue: { trackRequest, releaseRequest } }
      ]
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should track reads and release them on completion', async () => {
    await run(createRequest('GET', '/api/commerce/products'));

    expect(trackRequest).toHaveBeenCalledWith('read');
    expect(release).toHaveBeenCalled();
  });

  it('should track writes and release them on completion', async () => {
    await run(createRequest('POST', '/api/commerce/products'));

    expect(trackRequest).toHaveBeenCalledWith('write');
    expect(release).toHaveBeenCalled();
  });

  it('should skip the loader when the legacy header is present and strip it', async () => {
    const headers = new HttpHeaders().set(SKIP_LOADER_HEADER, 'true');

    const forwarded = await run(createRequest('GET', '/api/data', new HttpContext(), headers));

    expect(trackRequest).not.toHaveBeenCalled();
    expect(forwarded.headers.has(SKIP_LOADER_HEADER)).toBe(false);
    expect(forwarded.context.get(SKIP_GLOBAL_LOADER)).toBe(true);
  });

  it('should skip the loader when the context token is set', async () => {
    await run(createRequest('GET', '/api/data', skipGlobalLoader()));

    expect(trackRequest).not.toHaveBeenCalled();
  });

  it('should skip endpoints that opt out via header', async () => {
    const headers = new HttpHeaders().set(SKIP_LOADER_HEADER, 'true');

    await run(createRequest('POST', '/api/commerce/assistant/chat', new HttpContext(), headers));

    expect(trackRequest).not.toHaveBeenCalled();
  });

  it('should skip static assets', async () => {
    await run(createRequest('GET', '/assets/images/logo.png'));

    expect(trackRequest).not.toHaveBeenCalled();
  });
});
