import { Loader2 } from 'lucide-react';

const Spinner = ({ label = 'Loading…', className = '' }) => (
  <div className={`flex flex-col items-center justify-center gap-3 py-20 text-ink/50 ${className}`}>
    <Loader2 className="h-7 w-7 animate-spin text-maroon-900" />
    <p className="text-sm">{label}</p>
  </div>
);

export default Spinner;
