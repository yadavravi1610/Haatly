import { Minus, Plus } from 'lucide-react';

const QuantityPicker = ({ name, value, max = Infinity, onChange, disabled = false }) => (
  <div role="group" aria-label={`Quantity of ${name}`} className="inline-flex items-center rounded-full border border-line">
    <button type="button" aria-label="Decrease quantity" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)} className="icon-btn disabled:opacity-40"><Minus className="h-4 w-4" /></button>
    <span aria-live="polite" className="min-w-8 text-center font-semibold tabular-nums">{value}</span>
    <button type="button" aria-label="Increase quantity" disabled={disabled || value >= max} onClick={() => onChange(value + 1)} className="icon-btn disabled:opacity-40"><Plus className="h-4 w-4" /></button>
  </div>
);

export default QuantityPicker;
