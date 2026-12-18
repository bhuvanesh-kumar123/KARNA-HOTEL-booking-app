import { Minus, Plus } from 'lucide-react';

const QuantityStepper = ({ value, onChange, min = 1, max = 99, disabled = false }) => (
  <div className="inline-flex items-center rounded-full border border-black/10 bg-white">
    <button
      type="button"
      onClick={() => onChange(Math.max(min, value - 1))}
      disabled={disabled || value <= min}
      className="grid h-9 w-9 place-items-center rounded-full text-ink/70 transition hover:bg-maroon-50 disabled:opacity-30"
      aria-label="Decrease quantity"
    >
      <Minus className="h-3.5 w-3.5" />
    </button>
    <span className="w-8 text-center text-sm font-semibold tabular-nums">{value}</span>
    <button
      type="button"
      onClick={() => onChange(Math.min(max, value + 1))}
      disabled={disabled || value >= max}
      className="grid h-9 w-9 place-items-center rounded-full text-ink/70 transition hover:bg-maroon-50 disabled:opacity-30"
      aria-label="Increase quantity"
    >
      <Plus className="h-3.5 w-3.5" />
    </button>
  </div>
);

export default QuantityStepper;
