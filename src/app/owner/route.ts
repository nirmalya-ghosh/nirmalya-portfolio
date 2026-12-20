import { redirect } from "next/navigation";
import { getOwnerSession } from "@/lib/auth";

export async function GET() {
  if (await getOwnerSession()) redirect("/");
  redirect("/api/auth/google");
}
