import { TestBed } from '@angular/core/testing';

import { LoggerService } from '@core/services/logger.service';
import { NetworkErrorService } from '@core/services/network-error.service';

import { GlobalErrorHandler } from './global-error-handler';

describe('GlobalErrorHandler', () => {
  let handler: GlobalErrorHandler;
  let loggerMock: jest.Mocked<LoggerService>;
  let networkErrorServiceMock: jest.Mocked<NetworkErrorService>;

  beforeEach(() => {
    loggerMock = {
      debug: jest.fn(),
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn()
    } as unknown as jest.Mocked<LoggerService>;

    networkErrorServiceMock = {
      triggerConnectionError: jest.fn()
    } as unknown as jest.Mocked<NetworkErrorService>;

    TestBed.configureTestingModule({
      providers: [
        GlobalErrorHandler,
        { provide: LoggerService, useValue: loggerMock },
        { provide: NetworkErrorService, useValue: networkErrorServiceMock }
      ]
    });

    handler = TestBed.inject(GlobalErrorHandler);
  });

  it('should trigger connection error on Chrome/esbuild dynamic import failure', () => {
    const error = new TypeError(
      'Failed to fetch dynamically imported module: http://localhost:4200/chunk-ZRMJM5XB.js'
    );

    handler.handleError(error);

    expect(networkErrorServiceMock.triggerConnectionError).toHaveBeenCalledWith('chunk-error');
    expect(loggerMock.error).toHaveBeenCalledWith(
      'Network chunk error detected',
      expect.stringContaining('Failed to fetch dynamically imported module'),
      'GlobalErrorHandler'
    );
  });

  it('should trigger connection error on Firefox dynamic import failure', () => {
    const error = new TypeError('error loading dynamically imported module: http://localhost:4200/chunk.js');

    handler.handleError(error);

    expect(networkErrorServiceMock.triggerConnectionError).toHaveBeenCalledWith('chunk-error');
  });

  it('should trigger connection error on Safari module script failure', () => {
    const error = new Error('Importing a module script failed.');

    handler.handleError(error);

    expect(networkErrorServiceMock.triggerConnectionError).toHaveBeenCalledWith('chunk-error');
  });

  it('should trigger connection error on Webpack ChunkLoadError', () => {
    const error = new Error('Loading chunk 12 failed.');

    handler.handleError(error);

    expect(networkErrorServiceMock.triggerConnectionError).toHaveBeenCalledWith('chunk-error');
  });

  it('should unwrap promise rejection objects containing chunk errors', () => {
    const wrapped = {
      rejection: new TypeError('Failed to fetch dynamically imported module: http://localhost:4200/chunk-123.js')
    };

    handler.handleError(wrapped);

    expect(networkErrorServiceMock.triggerConnectionError).toHaveBeenCalledWith('chunk-error');
  });

  it('should log regular errors without triggering connection dialog', () => {
    const error = new Error('Regular runtime error');

    handler.handleError(error);

    expect(networkErrorServiceMock.triggerConnectionError).not.toHaveBeenCalled();
    expect(loggerMock.error).toHaveBeenCalledWith(
      'Unhandled error',
      error,
      'GlobalErrorHandler'
    );
  });
});
