import { Icon } from "@/components/ui/Icon";
import type { Faq } from "@/lib/faq";

/** Questions that open in place (native details/summary: works without JavaScript). */
export function FaqList({ items }: { items: Faq[] }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
      {items.map((f) => (
        <li key={f.q}>
          <details className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 font-semibold hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
              {f.q}
              <Icon name="chevron" className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-180" />
            </summary>
            <p className="px-5 pb-5 text-muted">{f.a}</p>
          </details>
        </li>
      ))}
    </ul>
  );
}
