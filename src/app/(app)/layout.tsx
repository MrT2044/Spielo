import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getMe } from "@/server/wallet";
import { BalanceProvider } from "@/hooks/useBalance";
import { AppHeader } from "@/components/AppHeader";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const me = await getMe(user.id);
  return (
    <BalanceProvider initial={me}>
      <AppHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-3 py-4">{children}</main>
    </BalanceProvider>
  );
}
