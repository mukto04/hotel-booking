import { Card, Field, inputCls, SubmitButton } from "@/components/admin-ui";
import { ImageListField } from "@/components/ImageFields";
import { saveRoomTypeAction } from "@/lib/actions/admin-config";
import { parseList } from "@/lib/format";
import type { RoomType } from "@prisma/client";

export default function RoomForm({ room }: { room?: RoomType }) {
  return (
    <form action={saveRoomTypeAction} className="space-y-6">
      {room && <input type="hidden" name="id" value={room.id} />}
      <Card title="Room details">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Name">
            <input name="name" required defaultValue={room?.name} className={inputCls} placeholder="Deluxe Sea View" />
          </Field>
          <Field label="URL slug" hint="Leave blank to generate from the name.">
            <input name="slug" defaultValue={room?.slug} className={inputCls} placeholder="deluxe-sea-view" />
          </Field>
          <Field label="Category" hint="e.g. Standard, Deluxe, Suite, Family">
            <input name="category" required defaultValue={room?.category ?? "Standard"} className={inputCls} />
          </Field>
          <Field label="Price per night">
            <input name="price" type="number" step="0.01" min="0" required defaultValue={room?.price} className={inputCls} />
          </Field>
          <Field label="Size (m²)">
            <input name="size" type="number" min="1" defaultValue={room?.size ?? 30} className={inputCls} />
          </Field>
          <Field label="Max guests">
            <input name="maxGuests" type="number" min="1" defaultValue={room?.maxGuests ?? 2} className={inputCls} />
          </Field>
          <Field label="Bed">
            <input name="bed" defaultValue={room?.bed ?? "1 Queen bed"} className={inputCls} />
          </Field>
          <Field label="View">
            <input name="view" defaultValue={room?.view ?? ""} className={inputCls} placeholder="Sea view" />
          </Field>
          <Field label="Badge tag" hint="Optional highlight, e.g. Best seller">
            <input name="tag" defaultValue={room?.tag ?? ""} className={inputCls} />
          </Field>
          <Field label="Sort order" hint="Lower numbers appear first.">
            <input name="sortOrder" type="number" defaultValue={room?.sortOrder ?? 0} className={inputCls} />
          </Field>
          <Field label="Description" className="md:col-span-2">
            <textarea name="description" rows={4} required defaultValue={room?.description} className={inputCls} />
          </Field>
          <Field label="Amenities" hint="One per line (or comma separated)." className="md:col-span-2">
            <textarea
              name="amenities"
              rows={5}
              defaultValue={parseList(room?.amenities).join("\n")}
              className={inputCls}
              placeholder={"Free Wi-Fi\nAir conditioning\nBreakfast included"}
            />
          </Field>
        </div>
      </Card>
      <Card title="Photo gallery">
        <ImageListField name="images" defaultValue={parseList(room?.images)} label="Images (first one is the cover)" />
      </Card>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ink/10 bg-white p-5">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" name="isActive" defaultChecked={room ? room.isActive : true} className="h-4 w-4 accent-[#1d3a2f]" />
          Active (visible & bookable on the website)
        </label>
        <SubmitButton>{room ? "Save changes" : "Create room type"}</SubmitButton>
      </div>
    </form>
  );
}
