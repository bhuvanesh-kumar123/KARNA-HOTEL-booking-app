import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, initials, statusLabel } from '../utils/format';

describe('format helpers', () => {
  it('formats INR currency without decimals', () => {
    expect(formatCurrency(1299)).toBe('₹1,299');
    expect(formatCurrency(undefined)).toBe('₹0');
  });

  it('turns status keys into labels', () => {
    expect(statusLabel('out_for_delivery')).toBe('Out For Delivery');
  });

  it('builds initials from a name', () => {
    expect(initials('Karna Hotel')).toBe('KH');
    expect(initials('')).toBe('');
  });
});

describe('StatusBadge', () => {
  it('renders a human-readable status', () => {
    render(<StatusBadge status="preparing" />);
    expect(screen.getByText('Preparing')).toBeInTheDocument();
  });
});
