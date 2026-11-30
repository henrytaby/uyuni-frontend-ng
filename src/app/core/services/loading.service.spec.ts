import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router } from '@angular/router';

import { LOADER_DEBOUNCE_MS, LOADER_MIN_VISIBLE_MS, LOADER_WATCHDOG_MS } from '@core/models/loading.model';

import { LoadingService } from './loading.service';
import { LoggerService } from './logger.service';

describe('LoadingService', () => {
  let service: LoadingService;
  let routerMock: jest.Mocked<Router>;
  let loggerMock: jest.Mocked<LoggerService>;
  let emitRouterEvent: (event: unknown) => void;
  let subscriptionUnsubscribe: jest.Mock;

  beforeEach(() => {
    loggerMock = {
      debug: jest.fn(),
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn()
    } as unknown as jest.Mocked<LoggerService>;

    subscriptionUnsubscribe = jest.fn();

    routerMock = {
      events: {
        subscribe: jest.fn((callback: (event: unknown) => void) => {
          emitRouterEvent = callback;
          return { unsubscribe: subscriptionUnsubscribe };
        })
      }
    } as unknown as jest.Mocked<Router>;

    TestBed.configureTestingModule({
      providers: [
        LoadingService,
        { provide: Router, useValue: routerMock },
        { provide: LoggerService, useValue: loggerMock }
      ]
    });

    service = TestBed.inject(LoadingService);
  });

  afterEach(() => {
    service.ngOnDestroy();
  });

  describe('initial state', () => {
    it('should start idle', () => {
      expect(service.isFetching()).toBe(false);
      expect(service.isNavigating()).toBe(false);
      expect(service.isSaving()).toBe(false);
      expect(service.hasPendingRequests()).toBe(false);
      expect(service.isStalled()).toBe(false);
    });

    it('should subscribe to router events', () => {
      expect(routerMock.events.subscribe).toHaveBeenCalled();
    });
  });

  describe('read tracking', () => {
    it('should debounce the indicator by LOADER_DEBOUNCE_MS', fakeAsync(() => {
      service.trackRequest('read');

      expect(service.isFetching()).toBe(false);

      tick(LOADER_DEBOUNCE_MS - 1);
      expect(service.isFetching()).toBe(false);

      tick(1);
      expect(service.isFetching()).toBe(true);

      service.forceReset();
    }));

    it('should not show the indicator when the request finishes before the debounce', fakeAsync(() => {
      service.trackRequest('read');
      service.releaseRequest('read');

      tick(LOADER_DEBOUNCE_MS);
      expect(service.isFetching()).toBe(false);
    }));

    it('should keep the indicator for LOADER_MIN_VISIBLE_MS after the last release', fakeAsync(() => {
      service.trackRequest('read');
      tick(LOADER_DEBOUNCE_MS);
      expect(service.isFetching()).toBe(true);

      service.releaseRequest('read');
      expect(service.isFetching()).toBe(true);

      tick(LOADER_MIN_VISIBLE_MS);
      expect(service.isFetching()).toBe(false);
    }));

    it('should aggregate concurrent reads', fakeAsync(() => {
      service.trackRequest('read');
      service.trackRequest('read');
      tick(LOADER_DEBOUNCE_MS);
      expect(service.isFetching()).toBe(true);

      service.releaseRequest('read');
      expect(service.isFetching()).toBe(true);

      service.releaseRequest('read');
      tick(LOADER_MIN_VISIBLE_MS);
      expect(service.isFetching()).toBe(false);
    }));

    it('should never expose a negative pending count', () => {
      service.releaseRequest('read');
      expect(service.hasPendingRequests()).toBe(false);
    });
  });

  describe('write tracking', () => {
    it('should track writes without affecting the global indicator', () => {
      service.trackRequest('write');

      expect(service.isSaving()).toBe(true);
      expect(service.isFetching()).toBe(false);
      expect(service.hasPendingRequests()).toBe(true);

      service.releaseRequest('write');
      expect(service.isSaving()).toBe(false);
    });
  });

  describe('watchdog', () => {
    it('should flag a stalled load without hiding the real state', fakeAsync(() => {
      service.trackRequest('read');
      tick(LOADER_DEBOUNCE_MS);
      tick(LOADER_WATCHDOG_MS);

      expect(service.isStalled()).toBe(true);
      expect(service.isFetching()).toBe(true);
      expect(loggerMock.warn).toHaveBeenCalledWith(
        expect.stringContaining('20s'),
        undefined,
        'LoadingService'
      );

      service.forceReset();
    }));
  });

  describe('forceReset', () => {
    it('should clear reads, writes and timers', fakeAsync(() => {
      service.trackRequest('read');
      service.trackRequest('write');
      tick(LOADER_DEBOUNCE_MS);

      service.forceReset();

      expect(service.isFetching()).toBe(false);
      expect(service.isSaving()).toBe(false);
      expect(service.isStalled()).toBe(false);
      expect(service.hasPendingRequests()).toBe(false);

      tick(LOADER_MIN_VISIBLE_MS);
      expect(service.isFetching()).toBe(false);
    }));

    it('should ignore releases from requests started before the reset', fakeAsync(() => {
      const releaseBeforeReset = service.trackRequest('read');
      service.forceReset();

      const releaseAfterReset = service.trackRequest('read');
      releaseBeforeReset();

      expect(service.hasPendingRequests()).toBe(true);

      tick(LOADER_DEBOUNCE_MS);
      expect(service.isFetching()).toBe(true);

      releaseAfterReset();
      tick(LOADER_MIN_VISIBLE_MS);
      expect(service.isFetching()).toBe(false);
    }));
  });

  describe('router events', () => {
    it('should set isNavigating on NavigationStart', () => {
      emitRouterEvent(new NavigationStart(1, '/test'));
      expect(service.isNavigating()).toBe(true);
    });

    it.each([
      new NavigationEnd(1, '/test', '/test'),
      new NavigationCancel(1, '/test', 'cancelled'),
      new NavigationError(1, '/test', new Error('test'))
    ])('should clear isNavigating on %p', event => {
      emitRouterEvent(new NavigationStart(1, '/test'));
      emitRouterEvent(event);
      expect(service.isNavigating()).toBe(false);
    });

    it('should not reset in-flight request state on navigation', fakeAsync(() => {
      service.trackRequest('write');

      emitRouterEvent(new NavigationStart(1, '/test'));

      expect(service.isSaving()).toBe(true);
      service.forceReset();
      tick(0);
    }));
  });

  describe('ngOnDestroy', () => {
    it('should unsubscribe from router events and clear timers', fakeAsync(() => {
      service.trackRequest('read');
      service.ngOnDestroy();

      tick(LOADER_DEBOUNCE_MS);
      expect(service.isFetching()).toBe(false);
      expect(subscriptionUnsubscribe).toHaveBeenCalled();
    }));
  });
});
