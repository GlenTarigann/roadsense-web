import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import WargaPortal from "@/components/WargaPortal";

export const dynamic = "force-dynamic";

export default async function WargaPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role === "pu_officer") {
    redirect("/pu");
  }

  return <WargaPortal user={session} />;
}
