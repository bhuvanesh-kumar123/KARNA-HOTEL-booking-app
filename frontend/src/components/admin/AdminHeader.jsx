const AdminHeader = ({ title, subtitle, children }) => (
  <div className="flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="font-display text-2xl font-bold text-charcoal md:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-ink/50">{subtitle}</p>}
    </div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </div>
);

export default AdminHeader;
