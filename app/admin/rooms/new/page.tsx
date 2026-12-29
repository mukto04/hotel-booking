import Link from "next/link";
import { PageHeader } from "@/components/admin-ui";
import Banner from "@/components/admin/Banner";
import RoomForm from "@/components/admin/RoomForm";

export default async function NewRoomPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="max-w-4xl">
      <PageHeader title="New room type" subtitle="You can add the physical rooms right after saving.">
        <Link href="/admin/rooms" className="text-sm font-bold text-mute hover:text-forest">← All rooms</Link>
      </PageHeader>
      <Banner error={sp.error} />
      <RoomForm />
    </div>
  );
}
