import { CircleAlert, CircleCheck, Users } from "lucide-react";
import type {
    DebtorDueRow,
    DebtorSchedule,
    DueCell,
} from "@/app/actions/dashboard/dashboard.types";
import { UserAvatar } from "@/components/user-avatar";
import { thaiShortMonthYear } from "@/lib/date";
import { baht } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SectionCard, SectionEmpty } from "./section-card";

const sum = (rows: DebtorDueRow[], pick: (r: DebtorDueRow) => number) =>
    rows.reduce((s, r) => s + pick(r), 0);

/** Sticky first column so names stay visible while the months scroll. */
const NAME_COL =
    "sticky left-0 z-10 bg-card pl-5 pr-3 text-left after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-border sm:after:hidden";
const NUM_COL = "px-3 text-right tabular-nums whitespace-nowrap";

export function DebtorScheduleCard({ schedule }: { schedule: DebtorSchedule }) {
    const { months, rows } = schedule;
    const hasArrears = rows.some((r) => r.arrears > 0);

    return (
        <SectionCard
            title="ยอดที่ลูกหนี้แต่ละคนต้องชำระ"
            description="รวมทุกสัญญาของแต่ละคน แยกตามเดือนที่ครบกำหนด"
            href="/manage/debtors"
            linkLabel="ลูกหนี้"
        >
            {rows.length === 0 ? (
                <SectionEmpty
                    icon={
                        <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                            <Users className="size-6" />
                        </span>
                    }
                    title="ยังไม่มีลูกหนี้ที่กำลังผ่อน"
                >
                    เมื่อเพิ่มรายการหนี้ ยอดที่แต่ละคนต้องชำระจะแสดงที่นี่
                </SectionEmpty>
            ) : (
                <div className="overflow-x-auto pb-1">
                    <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
                        <thead className="text-xs text-muted-foreground">
                            <tr className="*:border-b *:py-2 *:font-normal">
                                <th scope="col" className={NAME_COL}>
                                    ลูกหนี้
                                </th>
                                {hasArrears && (
                                    <th scope="col" className={NUM_COL}>
                                        ค้างจากเดือนก่อน
                                    </th>
                                )}
                                {months.map((m, i) => (
                                    <th
                                        key={m}
                                        scope="col"
                                        className={cn(
                                            NUM_COL,
                                            i === 0 &&
                                                "bg-muted/60 font-semibold! text-foreground",
                                        )}
                                    >
                                        {i === 0
                                            ? "เดือนนี้"
                                            : thaiShortMonthYear(`${m}-01`)}
                                    </th>
                                ))}
                                <th scope="col" className={cn(NUM_COL, "pr-5")}>
                                    คงเหลือทั้งหมด
                                </th>
                            </tr>
                        </thead>

                        <tbody>
                            {rows.map((r) => (
                                <tr
                                    key={r.userId}
                                    className="*:border-b *:py-2.5"
                                >
                                    <th scope="row" className={NAME_COL}>
                                        <span className="flex max-w-44 items-center gap-2.5 font-normal">
                                            <UserAvatar
                                                name={r.name}
                                                picture={r.picture}
                                                className="size-8"
                                            />
                                            <span className="grid min-w-0 gap-0.5">
                                                <span className="truncate font-medium">
                                                    {r.name ?? "ไม่ระบุชื่อ"}
                                                </span>
                                                <span className="truncate text-xs text-muted-foreground">
                                                    {r.activeDebts} สัญญา
                                                </span>
                                            </span>
                                        </span>
                                    </th>
                                    {hasArrears && (
                                        <td className={NUM_COL}>
                                            {r.arrears > 0 ? (
                                                <Amount
                                                    amount={r.arrears}
                                                    count={r.arrearsCount}
                                                    late
                                                />
                                            ) : (
                                                <Dash />
                                            )}
                                        </td>
                                    )}
                                    {r.cells.map((c, i) => (
                                        <td
                                            key={months[i]}
                                            className={cn(
                                                NUM_COL,
                                                i === 0 && "bg-muted/60",
                                            )}
                                        >
                                            <MonthCell cell={c} />
                                        </td>
                                    ))}
                                    <td
                                        className={cn(
                                            NUM_COL,
                                            "pr-5 font-semibold",
                                        )}
                                    >
                                        {baht(r.remaining)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>

                        <tfoot className="font-semibold">
                            <tr className="*:py-3">
                                <th scope="row" className={NAME_COL}>
                                    รวม {rows.length} คน
                                </th>
                                {hasArrears && (
                                    <td
                                        className={cn(
                                            NUM_COL,
                                            "text-destructive",
                                        )}
                                    >
                                        {baht(sum(rows, (r) => r.arrears))}
                                    </td>
                                )}
                                {months.map((m, i) => {
                                    const paid = sum(
                                        rows,
                                        (r) => r.cells[i].paid,
                                    );
                                    return (
                                        <td
                                            key={m}
                                            className={cn(
                                                NUM_COL,
                                                i === 0 && "bg-muted/60",
                                            )}
                                        >
                                            <span className="grid justify-items-end gap-0.5">
                                                {baht(
                                                    sum(
                                                        rows,
                                                        (r) =>
                                                            r.cells[i].amount,
                                                    ),
                                                )}
                                                {paid > 0 && (
                                                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                                                        <CircleCheck className="size-3" />
                                                        ชำระแล้ว {baht(paid)}
                                                    </span>
                                                )}
                                            </span>
                                        </td>
                                    );
                                })}
                                <td className={cn(NUM_COL, "pr-5")}>
                                    {baht(sum(rows, (r) => r.remaining))}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            )}
        </SectionCard>
    );
}

function MonthCell({ cell }: { cell: DueCell }) {
    if (cell.amount > 0)
        return (
            <Amount
                amount={cell.amount}
                count={cell.count}
                late={cell.overdue > 0}
            />
        );
    if (cell.paid > 0)
        return (
            <span className="grid justify-items-end gap-0.5 text-emerald-700 dark:text-emerald-300">
                <span className="font-medium">{baht(cell.paid)}</span>
                <span className="inline-flex items-center gap-1 text-xs">
                    <CircleCheck className="size-3" />
                    ชำระแล้ว
                </span>
            </span>
        );
    return <Dash />;
}

function Amount({
    amount,
    count,
    late = false,
}: {
    amount: number;
    count: number;
    late?: boolean;
}) {
    return (
        <span className="grid justify-items-end gap-0.5">
            <span className={cn("font-medium", late && "text-destructive")}>
                {baht(amount)}
            </span>
            <span
                className={cn(
                    "inline-flex items-center gap-1 text-xs",
                    late ? "text-destructive" : "text-muted-foreground",
                )}
            >
                {late && (
                    <CircleAlert className="size-3" aria-label="ค้างชำระ" />
                )}
                {count} งวด
            </span>
        </span>
    );
}

function Dash() {
    return <span className="text-muted-foreground/60">–</span>;
}
