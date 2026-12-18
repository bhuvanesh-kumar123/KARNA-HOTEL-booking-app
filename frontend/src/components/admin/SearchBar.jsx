import { Search } from 'lucide-react';

const SearchBar = ({ value, onChange, placeholder = 'Search…', onSubmit }) => (
  <form
    onSubmit={(e) => {
      e.preventDefault();
      onSubmit?.();
    }}
    className="relative w-full sm:max-w-xs"
  >
    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
    <input
      className="input pl-9"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  </form>
);

export default SearchBar;
