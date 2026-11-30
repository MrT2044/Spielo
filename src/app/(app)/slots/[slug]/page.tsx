import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMachine } from "@/games/slots/machines";
import { toMachineInfo } from "@/components/slots/machine-info";
import { SlotMachine } from "@/components/slots/SlotMachine";

export async function generateMetadata({ params }: PageProps<"/slots/[slug]">): Promise<Metadata> {
  const m = getMachine((await params).slug);
  return { title: m?.displayName ?? "Automat" };
}

export default async function SlotPage({ params }: PageProps<"/slots/[slug]">) {
  const machine = getMachine((await params).slug);
  if (!machine) notFound();
  return <SlotMachine key={machine.slug} info={toMachineInfo(machine)} />;
}
