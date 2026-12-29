import { db } from "./db";
import { parseList } from "./format";
import type { RoomCardData } from "@/components/RoomCard";

export async function getRoomCards(): Promise<RoomCardData[]> {
  const rooms = await db.roomType.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { price: "asc" }] });
  return rooms.map((r) => ({
    slug: r.slug,
    name: r.name,
    category: r.category,
    price: r.price,
    size: r.size,
    maxGuests: r.maxGuests,
    view: r.view,
    tag: r.tag,
    image: parseList(r.images)[0] || "",
  }));
}

export const getCategories = (rooms: { category: string }[]) => Array.from(new Set(rooms.map((r) => r.category)));
