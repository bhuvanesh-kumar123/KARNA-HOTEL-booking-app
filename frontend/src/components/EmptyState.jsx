import { Link } from 'react-router-dom';

const EmptyState = ({ icon: Icon, title, description, actionLabel, actionTo, onAction }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-black/10 bg-white/60 px-6 py-16 text-center">
    {Icon && (
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-maroon-50 text-maroon-900">
        <Icon className="h-7 w-7" />
      </span>
    )}
    <h3 className="font-display text-xl font-semibold text-charcoal">{title}</h3>
    {description && <p className="mt-2 max-w-md text-sm text-ink/60">{description}</p>}
    {actionLabel && actionTo && (
      <Link to={actionTo} className="btn-primary mt-6">
        {actionLabel}
      </Link>
    )}
    {actionLabel && onAction && (
      <button type="button" onClick={onAction} className="btn-primary mt-6">
        {actionLabel}
      </button>
    )}
  </div>
);

export default EmptyState;
