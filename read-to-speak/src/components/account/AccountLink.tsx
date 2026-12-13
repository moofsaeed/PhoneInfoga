"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useAuthUser } from "@/hooks/use-auth-user";

export function AccountLink() {
  const user = useAuthUser();
  const pathname = usePathname();
  if (user === undefined) return <span className="inline-block h-11 w-11" aria-hidden="true" />;
  if (user) {
    return (
      <Link href="/me" className="btn btn-ghost btn-sm" aria-current={pathname === "/me" ? "page" : undefined}>
        <Icon name="user" />
        حسابي
      </Link>
    );
  }
  const next = pathname && pathname !== "/signin" ? `?next=${encodeURIComponent(pathname)}` : "";
  return (
    <Link href={`/signin${next}`} className="btn btn-ghost btn-sm">
      <Icon name="user" />
      دخول
    </Link>
  );
}
