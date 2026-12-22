import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import PuPortal from "@/components/PuPortal";

export const dynamic = "force-dynamic";

export default async function PuPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "pu_officer") {
    redirect("/warga");
  }

  return <PuPortal user={session} />;
}
