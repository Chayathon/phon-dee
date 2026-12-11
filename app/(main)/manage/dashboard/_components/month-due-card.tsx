import { CalendarCheck2, CircleCheck } from "lucide-react";
import type {
    DebtorDueRow,
    DebtorSchedule,
} from "@/app/actions/dashboard/dashboard.types";
import type { DebtItem } from "@/app/actions/debts/debt.types";
import { DateTile } from "@/components/debt/date-tile";
import { InstallmentStatusBadge } from "@/components/debt/status-badge";
import { UserAvatar } from "@/components/user-avatar";
import { CardFooter } from "@/components/ui/card";
import { daysUntil, thaiMonth } from "@/lib/date";
import { baht } from "@/lib/format";
import { PersonSheet } from "./person-sheet";
import { RemindAllButton } from "./remind-all-button";
import { SectionCard, SectionEmpty } from "./section-card";

const SHOWN = 6;

/** One debtor's share of the month shown, plus anything left over from earlier months. */
type PersonDue = {
    row: DebtorDueRow;
    /** Unpaid this month + arrears. */
    owed: number;
    count: number;
    /** Paid toward this month's installments. */
    paid: number;
    /** Most urgent unpaid due date: oldest arrears, else this month's next one. */
    dueDate: string | null;
};

/** Current month, unless every installment in it is paid — then the next month still owing. */
function pickMonth(schedule: DebtorSchedule) {
    const index = schedule.months.findIndex((_, i) =>
        schedule.rows.some((r) => r.cells[i].amount > 0),
    );
    return index === -1 ? 0 : index;
}

function peopleFor(rows: DebtorDueRow[], index: number): PersonDue[] {
    return rows
        .map((row) => {
            const cell = row.cells[index];
            return {
                row,
                owed: row.arrears + cell.amount,
                count: row.arrearsCount + cell.count,
                paid: cell.paid,
                dueDate: row.arrearsSince ?? cell.nextDue,
            };
        })
        .filter((p) => p.owed > 0 || p.paid > 0)
        .sort(
            (a, b) =>
                // Still owing first, most urgent first; fully paid last.
                Number(a.owed === 0) - Number(b.owed === 0) ||
                (a.dueDate ?? "").localeCompare(b.dueDate ?? "") ||
                b.owed - a.owed,
        );
}

export function MonthDueCard({
    schedule,
    debts,
    today,
}: {
    schedule: DebtorSchedule;
    /** Active debts per userId, for the remind / pay actions. */
    debts: Record<string, DebtItem[]>;
    today: string;
}) {
    const index = pickMonth(schedule);
    const monthIso = `${schedule.months[index]}-01`;
    const people = peopleFor(schedule.rows, index);
    const settled = people.filter((p) => p.owed === 0).length;
    const owed = people.reduce((s, p) => s + p.owed, 0);
    const paid = people.reduce((s, p) => s + p.paid, 0);
    const hidden = people.length - SHOWN;
    const owingDebts = people
        .filter((p) => p.owed > 0)
        .flatMap((p) => debts[p.row.userId] ?? []);

    return (
        <SectionCard
            title={
                index === 0
                    ? "ยอดที่ต้องชำระเดือนนี้"
                    : `ยอดที่ต้องชำระ ${thaiMonth(monthIso)}`
            }
            description={
                people.length > 0
                    ? `ชำระครบแล้ว ${settled} จาก ${people.length} คน`
                    : undefined
            }
            aside={
                owingDebts.length > 0 && (
                    <RemindAllButton
                        debts={owingDebts}
                        month={schedule.months[index]}
                    />
                )
            }
            href="/manage/debts"
            linkLabel={hidden > 0 ? `ดูอีก ${hidden} คน` : "รายการหนี้"}
        >
            {index > 0 && (
                <p className="mx-5 mb-1 flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    <CircleCheck className="size-4 shrink-0" />
                    {index === 1
                        ? "เดือนนี้ทุกคนชำระครบแล้ว"
                        : `ทุกคนชำระครบถึง${thaiMonth(`${schedule.months[index - 1]}-01`)}แล้ว`}
                </p>
            )}

            {people.length === 0 ? (
                <SectionEmpty
                    icon={
                        <span className="flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                            <CalendarCheck2 className="size-6" />
                        </span>
                    }
                    title="ไม่มียอดที่ต้องชำระ"
                >
                    ยังไม่มีลูกหนี้ที่กำลังผ่อนอยู่
                </SectionEmpty>
            ) : (
                <>
                    <ul className="divide-y px-5 pb-1">
                        {people.slice(0, SHOWN).map((p) => (
                            <PersonRow
                                key={p.row.userId}
                                person={p}
                                debts={debts[p.row.userId] ?? []}
                                month={schedule.months[index]}
                                today={today}
                            />
                        ))}
                    </ul>
                    <CardFooter className="mt-auto items-end justify-between gap-3 rounded-b-3xl px-5 py-4">
                        <div className="grid gap-0.5">
                            <span className="text-sm font-medium text-muted-foreground">
                                ยอดรวมที่ต้องชำระ
                            </span>
                            {paid > 0 && (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 tabular-nums dark:text-emerald-300">
                                    <CircleCheck className="size-3" />
                                    ชำระแล้ว {baht(paid)}
                                </span>
                            )}
                        </div>
                        <span className="text-2xl font-bold tabular-nums">
                            {baht(owed)}
                        </span>
                    </CardFooter>
                </>
            )}
        </SectionCard>
    );
}

function PersonRow({
    person,
    debts,
    month,
    today,
}: {
    person: PersonDue;
    debts: DebtItem[];
    month: string;
    today: string;
}) {
    const { row, owed, count, paid, dueDate } = person;
    const settled = owed === 0;
    const days = dueDate ? daysUntil(dueDate, today) : 0;

    return (
        <li className="py-1">
            <PersonSheet
                name={row.name}
                picture={row.picture}
                debts={debts}
                month={month}
                today={today}
            >
                {settled || !dueDate ? (
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                        <CircleCheck className="size-6" />
                    </span>
                ) : (
                    <DateTile iso={dueDate} days={days} />
                )}
                <div className="grid min-w-0 flex-1 gap-0.5">
                    <span className="flex min-w-0 items-center gap-1.5">
                        <UserAvatar
                            name={row.name}
                            picture={row.picture}
                            className="size-5"
                            fallbackClassName="text-[10px]"
                        />
                        <span className="truncate font-medium">
                            {row.name ?? "ไม่ระบุชื่อ"}
                        </span>
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                        {settled ? `${row.activeDebts} สัญญา` : `${count} งวด`}
                        {row.arrears > 0 && (
                            <span className="text-destructive">
                                {" "}
                                · ค้างจากเดือนก่อน {baht(row.arrears)}
                            </span>
                        )}
                    </span>
                    {!settled && paid > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 tabular-nums dark:text-emerald-300">
                            <CircleCheck className="size-3 shrink-0" />
                            ชำระแล้ว {baht(paid)}
                        </span>
                    )}
                </div>
                <div className="grid shrink-0 justify-items-end gap-0.5 whitespace-nowrap">
                    {settled ? (
                        <>
                            <span className="text-base font-semibold text-emerald-700 tabular-nums dark:text-emerald-300">
                                {baht(paid)}
                            </span>
                            <InstallmentStatusBadge tone="paid" />
                        </>
                    ) : (
                        <>
                            <span className="text-base font-semibold tabular-nums">
                                {baht(owed)}
                            </span>
                            <InstallmentStatusBadge
                                tone={
                                    days < 0
                                        ? "overdue"
                                        : days === 0
                                          ? "soon"
                                          : "wait"
                                }
                                days={days}
                            />
                        </>
                    )}
                </div>
            </PersonSheet>
        </li>
    );
}
