import { ValidationVisibility } from './validation-visibility';

const invalid = { isValid: false, error: 'requerido' };
const valid = { isValid: true, error: null };

describe('ValidationVisibility', () => {
  it('should hide an error before the field is touched', () => {
    const visibility = new ValidationVisibility();

    expect(visibility.shouldShow('name', invalid)).toBe(false);
  });

  it('should show an error after the field is touched', () => {
    const visibility = new ValidationVisibility();
    visibility.touch('name');

    expect(visibility.shouldShow('name', invalid)).toBe(true);
  });

  it('should not show an error for a valid field even after touching', () => {
    const visibility = new ValidationVisibility();
    visibility.touch('name');

    expect(visibility.shouldShow('name', valid)).toBe(false);
  });

  it('should show all invalid errors when the form was submitted', () => {
    const visibility = new ValidationVisibility();

    expect(visibility.shouldShow('name', invalid, true)).toBe(true);
  });
});
