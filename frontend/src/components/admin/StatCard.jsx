const tones = {
  maroon: 'bg-maroon-50 text-maroon-800',
  gold: 'bg-gold-100 text-gold-800',
  emerald: 'bg-emerald-50 text-emerald-700',
  blue: 'bg-blue-50 text-blue-700',
  red: 'bg-red-50 text-red-700',
};

const StatCard = ({ icon: Icon, label, value, hint, tone = 'maroon', onClick }) => {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`card flex items-start gap-4 p-5 text-left ${
        onClick ? 'transition hover:-translate-y-0.5 hover:shadow-lg' : ''
      }`}
    >
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${tones[tone] || tones.maroon}`}>
        {Icon && <Icon className="h-5 w-5" />}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-ink/50">{label}</p>
        <p className="mt-1 font-display text-2xl font-bold text-charcoal">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-ink/40">{hint}</p>}
      </div>
    </Tag>
  );
};

export default StatCard;
