import { extractApiErrorMessage } from './api-error.utils';

const fallback = 'Error inesperado.';

describe('extractApiErrorMessage', () => {
  it('should return the business error detail string (400)', () => {
    const error = { error: { detail: 'La ronda de inversión no existe.' } };

    expect(extractApiErrorMessage(error, fallback)).toBe(
      'La ronda de inversión no existe.'
    );
  });

  it('should format a Pydantic validation error array (422)', () => {
    const error = {
      error: {
        detail: [
          { loc: ['body', 'investment_round_id'], msg: 'Field required', type: 'missing' },
          { loc: ['body', 'name'], msg: 'String should have at least 1 character' }
        ]
      }
    };

    expect(extractApiErrorMessage(error, fallback)).toBe(
      'investment_round_id: Field required; name: String should have at least 1 character'
    );
  });

  it('should return the fallback when detail is missing', () => {
    expect(extractApiErrorMessage({ error: {} }, fallback)).toBe(fallback);
    expect(extractApiErrorMessage({}, fallback)).toBe(fallback);
    expect(extractApiErrorMessage(null, fallback)).toBe(fallback);
  });

  it('should ignore blank detail strings and empty arrays', () => {
    expect(extractApiErrorMessage({ error: { detail: '   ' } }, fallback)).toBe(fallback);
    expect(extractApiErrorMessage({ error: { detail: [] } }, fallback)).toBe(fallback);
  });

  it('should not leak backend detail for server errors (5xx)', () => {
    const error = {
      status: 500,
      error: { detail: 'Traceback: connection to postgres refused' }
    };

    expect(extractApiErrorMessage(error, fallback)).toBe(fallback);
  });

  it('should not leak backend detail for network errors (status 0)', () => {
    const error = { status: 0, error: { detail: 'ECONNREFUSED /internal' } };

    expect(extractApiErrorMessage(error, fallback)).toBe(fallback);
  });

  it('should expose detail for business/validation errors (4xx)', () => {
    const error = { status: 422, error: { detail: 'investment_round_id: Field required' } };

    expect(extractApiErrorMessage(error, fallback)).toBe('investment_round_id: Field required');
  });
});