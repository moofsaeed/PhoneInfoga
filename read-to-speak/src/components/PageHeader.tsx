/** A page's title block: optional eyebrow, h1 and a lead paragraph. */
export function PageHeader({ eyebrow, title, children, actions }: { eyebrow?: string; title: React.ReactNode; children?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && <p className="text-sm font-bold text-accent-strong">{eyebrow}</p>}
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{title}</h1>
        {children && <p className="mt-2 text-lg text-muted">{children}</p>}
      </div>
      {actions}
    </div>
  );
}
