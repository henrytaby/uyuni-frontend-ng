import {
  getCostingMethodBadgeClass,
  getCostingMethodShortLabel,
  getSaleTotalUnits,
  getSaleUniqueBatches,
  isDeliveryPaidByCustomer,
  isDeliveryPaidByFree,
  Sale
} from './sale.model';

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

  describe('sale item & batch summary helpers', () => {
    const sampleSale: Pick<Sale, 'items'> = {
      items: [
        {
          id: 'i1',
          sale_id: 's1',
          product_id: 'p1',
          product_name: 'Lámpara',
          batch_id: 'b1',
          batch_code: 'AMZ-01',
          batch_name: 'Caja Amazon',
          batch_costing_method: 'WEIGHTED_RETAIL',
          quantity: 2,
          unit_price: 100,
          unit_cost: 40,
          total_price: 200,
          net_margin: 120
        },
        {
          id: 'i2',
          sale_id: 's1',
          product_id: 'p2',
          product_name: 'Cámara',
          batch_id: 'b2',
          batch_code: 'BAZ-01',
          batch_name: 'Bazar Reventa',
          batch_costing_method: 'SPECIFIC_ITEM',
          quantity: 1,
          unit_price: 150,
          unit_cost: 80,
          total_price: 150,
          net_margin: 70
        },
        {
          id: 'i3',
          sale_id: 's1',
          product_id: 'p3',
          product_name: 'Cable',
          batch_id: 'b1',
          batch_code: 'AMZ-01',
          batch_name: 'Caja Amazon',
          batch_costing_method: 'WEIGHTED_RETAIL',
          quantity: 3,
          unit_price: 20,
          unit_cost: 5,
          total_price: 60,
          net_margin: 45
        }
      ]
    };

    it('should compute total units across items', () => {
      expect(getSaleTotalUnits(sampleSale)).toBe(6);
      expect(getSaleTotalUnits({ items: [] })).toBe(0);
    });

    it('should deduplicate batches while preserving order', () => {
      const batches = getSaleUniqueBatches(sampleSale);
      expect(batches).toHaveLength(2);
      expect(batches.map(b => b.label)).toEqual(['AMZ-01', 'BAZ-01']);
      expect(batches[1].costingMethod).toBe('SPECIFIC_ITEM');
    });

    it('should return readable labels and badge classes for costing methods', () => {
      expect(getCostingMethodShortLabel('SPECIFIC_ITEM')).toBe('Bazar / Reventa');
      expect(getCostingMethodShortLabel('FLAT_AVERAGE')).toBe('Lote Mayorista');
      expect(getCostingMethodShortLabel('WEIGHTED_RETAIL')).toBe('Caja Normal');
      expect(getCostingMethodBadgeClass('SPECIFIC_ITEM')).toContain('amber');
    });
  });
});
