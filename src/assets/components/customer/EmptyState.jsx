
export default function EmptyState({
  icon: Icon,
  title,
  message,
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 px-5 py-12 text-center">
      {Icon && (
        <Icon
          size={38}
          className="mx-auto text-slate-600"
        />
      )}

      <h3 className="mt-4 font-bold text-white">
        {title}
      </h3>

      <p className="mt-2 text-sm text-slate-500">
        {message}
      </p>
    </div>
  );
}
