import { Link } from 'react-router-dom';

const SectionHeading = ({ eyebrow, title, description, actionLabel, actionTo, center = false }) => (
  <div
    className={`mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between ${
      center ? 'text-center md:flex-col md:items-center' : ''
    }`}
  >
    <div className={center ? 'mx-auto max-w-2xl' : 'max-w-2xl'}>
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <h2 className="section-title">{title}</h2>
      {description && <p className="mt-3 text-sm text-ink/60 md:text-base">{description}</p>}
    </div>
    {actionLabel && actionTo && (
      <Link to={actionTo} className="btn-outline btn-sm shrink-0">
        {actionLabel}
      </Link>
    )}
  </div>
);

export default SectionHeading;
