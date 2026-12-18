const Pagination = ({ page, pages, onChange }) => {
  if (!pages || pages <= 1) return null;
  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="btn-outline btn-sm"
      >
        Previous
      </button>
      <span className="inline-flex items-center px-3 text-sm text-ink/50">
        Page {page} of {pages}
      </span>
      <button
        type="button"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
        className="btn-outline btn-sm"
      >
        Next
      </button>
    </div>
  );
};

export default Pagination;
