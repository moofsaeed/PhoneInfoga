import { redirect } from "next/navigation";

/** "تقدّمي" became the dashboard in 2.0; the old link keeps working. */
export default function ProgressPage() {
  redirect("/dashboard");
}
