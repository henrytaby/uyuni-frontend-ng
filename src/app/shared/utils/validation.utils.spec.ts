import { allValid, firstError, requiredDate, requiredText, requiredValue } from './validation.utils';

describe('validation.utils', () => {
  describe('requiredValue', () => {
    it('should reject null, undefined and empty values', () => {
      expect(requiredValue(null, 'requerido').isValid).toBe(false);
      expect(requiredValue(undefined, 'requerido').isValid).toBe(false);
      expect(requiredValue('', 'requerido').isValid).toBe(false);
    });

    it('should accept a non-empty value', () => {
      expect(requiredValue('round-1', 'requerido')).toEqual({ isValid: true, error: null });
    });
  });

  describe('requiredText', () => {
    it('should reject empty and whitespace-only text', () => {
      expect(requiredText('', 'requerido').isValid).toBe(false);
      expect(requiredText('   ', 'requerido').isValid).toBe(false);
    });

    it('should accept text with content', () => {
      expect(requiredText('Caja Amazon', 'requerido')).toEqual({ isValid: true, error: null });
    });
  });

  describe('requiredDate', () => {
    it('should reject null and invalid dates', () => {
      expect(requiredDate(null, 'fecha requerida').isValid).toBe(false);
      expect(requiredDate(new Date(NaN), 'fecha requerida').isValid).toBe(false);
    });

    it('should accept a valid date', () => {
      expect(requiredDate(new Date(2026, 7, 15), 'fecha requerida')).toEqual({
        isValid: true,
        error: null
      });
    });
  });

  describe('firstError', () => {
    it('should return the first invalid error in order', () => {
      const result = firstError(
        { isValid: true, error: null },
        { isValid: false, error: 'primero' },
        { isValid: false, error: 'segundo' }
      );

      expect(result).toBe('primero');
    });

    it('should return null when all validations are valid', () => {
      expect(
        firstError({ isValid: true, error: null }, { isValid: true, error: null })
      ).toBeNull();
    });
  });

  describe('allValid', () => {
    it('should return true when every validation is valid', () => {
      expect(
        allValid([
          { isValid: true, error: null },
          { isValid: true, error: null }
        ])
      ).toBe(true);
    });

    it('should return false when at least one validation is invalid', () => {
      expect(
        allValid([
          { isValid: true, error: null },
          { isValid: false, error: 'error' }
        ])
      ).toBe(false);
    });

    it('should return true for an empty list', () => {
      expect(allValid([])).toBe(true);
    });
  });
});
