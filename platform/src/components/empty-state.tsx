export function EmptyState({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="rounded border border-am-hairline bg-am-panel p-8">
      <h2 className="text-lg font-medium tracking-tight">{title}</h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-am-meta">{body}</p>
    </div>
  );
}