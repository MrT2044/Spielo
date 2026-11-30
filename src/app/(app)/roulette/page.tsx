import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { recentNumbers } from "@/server/roulette-service";
import { RouletteGame } from "@/components/roulette/RouletteGame";

export const metadata: Metadata = { title: "Roulette" };

export default async function RoulettePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <RouletteGame initialHistory={await recentNumbers(user.id)} />;
}
