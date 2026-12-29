import { db } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { Card, Empty, Field, inputCls, PageHeader, SubmitButton, tableCls } from "@/components/admin-ui";
import Banner from "@/components/admin/Banner";
import PremiumSelect from "@/components/PremiumSelect";
import { deleteStaffAction, saveStaffAction } from "@/lib/actions/admin-config";

export const dynamic = "force-dynamic";

const ROLES = [
  "Receptionist",
  "Front Desk Manager",
  "Housekeeping",
  "Concierge",
  "Chef / Kitchen",
  "Maintenance",
  "Security",
  "Accountant",
];

export default async function StaffPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const [sp, staff] = await Promise.all([
    searchParams,
    db.user.findMany({ where: { role: { startsWith: "STAFF:" } }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="Hotel staff" subtitle="Manage your hotel team — receptionists, housekeeping, kitchen, security & more." />
      <Banner saved={sp.saved} error={sp.error} />

      <Card title="Add staff member">
        <form action={saveStaffAction} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Full name">
            <input name="name" required placeholder="e.g. Rahim Uddin" className={inputCls} />
          </Field>
          <Field label="Designation">
            <PremiumSelect
              name="designation"
              defaultValue="Receptionist"
              options={ROLES.map((r) => ({ value: r, label: r }))}
            />
          </Field>
          <Field label="Phone">
            <input name="phone" placeholder="+880 17…" className={inputCls} />
          </Field>
          <Field label="Email">
            <input name="email" type="email" required placeholder="staff@hotel.com" className={inputCls} />
          </Field>
          <Field label="Password (optional)" hint="Min 6 chars if they need login">
            <input name="password" type="password" placeholder="••••••" className={inputCls} />
          </Field>
          <div className="flex items-end">
            <SubmitButton pendingText="Adding…">Add staff</SubmitButton>
          </div>
        </form>
      </Card>

      {staff.length === 0 ? (
        <Empty>No staff members added yet. Add your first team member above.</Empty>
      ) : (
        <div className={tableCls.wrap}>
          <table className={tableCls.table}>
            <thead>
              <tr>
                {["Name", "Designation", "Contact", "Joined", "Action"].map((h) => (
                  <th key={h} className={tableCls.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {staff.map((m) => {
                const designation = m.role.replace(/^STAFF:/, "");
                return (
                  <tr key={m.id}>
                    <td className={tableCls.td}>
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-forest font-display text-sm text-paper">
                          {m.name[0]?.toUpperCase()}
                        </span>
                        <span className="font-semibold">{m.name}</span>
                      </div>
                    </td>
                    <td className={tableCls.td}>
                      <span className="rounded-full bg-sand px-3 py-1 text-xs font-bold text-forest">{designation}</span>
                    </td>
                    <td className={tableCls.td}>
                      <p className="text-sm">{m.email}</p>
                      {m.phone && <p className="text-xs text-mute">{m.phone}</p>}
                    </td>
                    <td className={`${tableCls.td} whitespace-nowrap text-xs text-mute`}>{fmtDate(m.createdAt)}</td>
                    <td className={tableCls.td}>
                      <form action={deleteStaffAction}>
                        <input type="hidden" name="id" value={m.id} />
                        <button className="rounded-full border border-red-200 px-3 py-1 text-xs font-bold text-red-600 transition hover:bg-red-600 hover:text-white">
                          Remove
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
