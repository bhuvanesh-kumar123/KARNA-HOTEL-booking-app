import { describe, expect, it } from 'vitest';
import { apiError } from '../services/api';

const errorWith = (data, extra = {}) => ({ response: { data }, ...extra });

describe('apiError', () => {
  it('surfaces field-level validation messages instead of the generic title', () => {
    const error = errorWith({
      success: false,
      message: 'Validation failed',
      errors: [
        { field: 'phone', message: 'Phone must be 10 digits' },
        { field: 'email', message: 'Valid email is required' },
      ],
    });
    expect(apiError(error)).toBe('Phone must be 10 digits · Valid email is required');
  });

  it('deduplicates repeated field messages', () => {
    const error = errorWith({
      message: 'Validation failed',
      errors: [
        { field: 'name', message: 'Name is required' },
        { field: 'name', message: 'Name is required' },
      ],
    });
    expect(apiError(error)).toBe('Name is required');
  });

  it('accepts plain string errors', () => {
    const error = errorWith({ message: 'Validation failed', errors: ['Pincode must be 6 digits'] });
    expect(apiError(error)).toBe('Pincode must be 6 digits');
  });

  it('falls back to the API message when there are no details', () => {
    expect(apiError(errorWith({ message: 'Coupon code already exists' }))).toBe('Coupon code already exists');
  });

  it('explains network failures clearly', () => {
    expect(apiError({ code: 'ERR_NETWORK', message: 'Network Error' })).toMatch(/Cannot reach the server/);
  });

  it('never returns an empty message', () => {
    expect(apiError(undefined)).toBe('Something went wrong. Please try again.');
  });
});
