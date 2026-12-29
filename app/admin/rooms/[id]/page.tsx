import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Card, Empty, Field, inputCls, PageHeader, SubmitButton } from "@/components/admin-ui";
import Banner from "@/components/admin/Banner";
import PremiumSelect from "@/components/PremiumSelect";
import ConfirmButton from "@/components/admin/ConfirmButton";
import RoomForm from "@/components/admin/RoomForm";
import { addUnitAction, deleteRoomTypeAction, deleteUnitAction, updateUnitAction } from "@/lib/actions/admin-config";

const STATUSES = ["AVAILABLE", "CLEANING", "MAINTENANCE"];

export default async function EditRoomPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const room = await db.roomType.findUnique({
    where: { id },
    include: { units: { orderBy: { number: "asc" } }, _count: { select: { bookings: true } } },
  });
  if (!room) notFound();
  const back = `/admin/rooms/${id}`;

  return (
    <div className="max-w-4xl">
      <PageHeader title={room.name} subtitle={`${room.units.length} unit(s) · ${room._count.bookings} booking(s)`}>
        <Link href="/admin/rooms" className="text-sm font-bold text-mute hover:text-forest">← All rooms</Link>
        <Link href={`/rooms/${room.slug}`} target="_blank" className="text-sm font-bold text-brass">View on site ↗</Link>
      </PageHeader>
      <Banner saved={sp.saved} error={sp.error} />
      <RoomForm room={room} />

      <Card title="Units (physical rooms)" className="mt-8">
        {room.units.length === 0 ? (
          <Empty>No units yet — guests cannot book this room type until you add at least one.</Empty>
        ) : (
          <div className="space-y-2">
            {room.units.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-ink/10 p-3">
                <form action={updateUnitAction} className="flex flex-1 flex-wrap items-center gap-3">
                  <input type="hidden" name="unitId" value={u.id} />
                  <input type="hidden" name="_back" value={back} />
                  <span className="w-20 font-display text-xl">{u.number}</span>
                  <label className="flex items-center gap-2 text-xs font-bold uppercase text-mute">
                    Floor
                    <input name="floor" defaultValue={u.floor} className={`${inputCls} !w-20`} />
                  </label>
                  <PremiumSelect
                    name="status"
                    defaultValue={u.status}
                    className="w-44"
                    options={STATUSES.map((s) => ({
                      value: s,
                      label: s.charAt(0) + s.slice(1).toLowerCase(),
                    }))}
                  />
                  <SubmitButton variant="ghost" className="!px-4 !py-1.5 !text-xs">Save</SubmitButton>
                </form>
                <form action={deleteUnitAction}>
                  <input type="hidden" name="unitId" value={u.id} />
                  <input type="hidden" name="_back" value={back} />
                  <ConfirmButton message={`Delete room ${u.number}?`}>Delete</ConfirmButton>
                </form>
              </div>
            ))}
          </div>
        )}

        <form action={addUnitAction} className="mt-6 grid gap-4 rounded-xl bg-sand/60 p-4 sm:grid-cols-[1fr_8rem_auto] sm:items-end">
          <input type="hidden" name="roomTypeId" value={room.id} />
          <input type="hidden" name="_back" value={back} />
          <Field label="Room number or range" hint='Single "101" or bulk "101-110".'>
            <input name="number" required className={inputCls} placeholder="101-110" />
          </Field>
          <Field label="Floor">
            <input name="floor" defaultValue="1" className={inputCls} />
          </Field>
          <SubmitButton pendingText="Adding…">Add unit(s)</SubmitButton>
        </form>
      </Card>

      <Card title="Danger zone" className="mt-8 border-red-200">
        <p className="mb-4 text-sm text-mute">
          {room._count.bookings > 0
            ? "This room type has bookings, so it will be deactivated (hidden from the website) rather than deleted."
            : "Permanently delete this room type and all its units."}
        </p>
        <form action={deleteRoomTypeAction}>
          <input type="hidden" name="id" value={room.id} />
          <ConfirmButton message="Are you sure?" className="rounded-full bg-red-600 px-5 py-2 text-sm font-bold text-white hover:bg-red-700">
            {room._count.bookings > 0 ? "Deactivate room type" : "Delete room type"}
          </ConfirmButton>
        </form>
      </Card>
    </div>
  );
}
