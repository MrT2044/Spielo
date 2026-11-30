import { redirect } from "next/navigation";
import { cookies } from "next/headers";

export default async function Home() {
  const hasSession = (await cookies()).has("session");
  redirect(hasSession ? "/lobby" : "/login");
}
