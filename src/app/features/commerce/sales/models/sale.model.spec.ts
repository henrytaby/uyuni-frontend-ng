import { isDeliveryPaidByCustomer, isDeliveryPaidByFree } from './sale.model';

describe('sale delivery paid by helpers', () => {
  describe('isDeliveryPaidByFree', () => {
    it('should accept FREE ignoring case and surrounding spaces', () => {
      expect(isDeliveryPaidByFree('free')).toBe(true);
      expect(isDeliveryPaidByFree('  Free  ')).toBe(true);
    });

    it('should treat unknown or empty values as not free', () => {
      expect(isDeliveryPaidByFree('CUSTOMER')).toBe(false);
      expect(isDeliveryPaidByFree('')).toBe(false);
      expect(isDeliveryPaidByFree(null)).toBe(false);
      expect(isDeliveryPaidByFree(undefined)).toBe(false);
    });
  });

  describe('isDeliveryPaidByCustomer', () => {
    it('should accept CUSTOMER ignoring case and surrounding spaces', () => {
      expect(isDeliveryPaidByCustomer('customer')).toBe(true);
      expect(isDeliveryPaidByCustomer('  Customer  ')).toBe(true);
    });

    it('should reject other values', () => {
      expect(isDeliveryPaidByCustomer('STORE')).toBe(false);
      expect(isDeliveryPaidByCustomer('FREE')).toBe(false);
      expect(isDeliveryPaidByCustomer(null)).toBe(false);
    });
  });
});
