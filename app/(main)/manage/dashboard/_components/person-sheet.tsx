"use client";

import { type ReactNode, useState } from "react";
import { ChevronRight, HandCoins, MessageCircle } from "lucide-react";
import type { DebtInstallment, DebtItem } from "@/app/actions/debts/debt.types";
import { dueThroughMonth } from "@/app/actions/debts/debt.due";
import { DebtPayAllDialog } from "@/app/(main)/manage/debts/_components/debt-pay-all-dialog";
import { DebtPayDialog } from "@/app/(main)/manage/debts/_components/debt-pay-dialog";
import { DebtRemindDialog } from "@/app/(main)/manage/debts/_components/debt-remind-dialog";
import { DateTile } from "@/components/debt/date-tile";
import { InstallmentStatusBadge } from "@/components/debt/status-badge";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerHeader,
    DrawerTitle,
} from "@/components/ui/drawer";
import { daysUntil, thaiMonth } from "@/lib/date";
import { baht } from "@/lib/format";

type DueRow = { debt: DebtItem; installment: DebtInstallment };

function dueThrough(debts: DebtItem[], month: string): DueRow[] {
    return debts
        .flatMap((debt) =>
            dueThroughMonth(debt.schedule, month).map((installment) => ({
                debt,
                installment,
            })),
        )
        .sort((a, b) =>
            a.installment.dueDate.localeCompare(b.installment.dueDate),
        );
}

export function PersonSheet({
    name,
    picture,
    debts,
    month,
    today,
    children,
}: {
    name: string | null;
    picture: string | null;
    debts: DebtItem[];
    month: string;
    today: string;
    children: ReactNode;
}) {
    const [reminding, setReminding] = useState<DebtItem[] | null>(null);
    const [listOpen, setListOpen] = useState(false);
    const [paying, setPaying] = useState<DueRow | null>(null);
    const [payDebt, setPayDebt] = useState<DebtItem | null>(null);
    const [payingAll, setPayingAll] = useState<DebtInstallment[] | null>(null);

    const rows = dueThrough(debts, month);
    const total = rows.reduce((s, r) => s + r.installment.amount, 0);

    function pay(row: DueRow) {
        setPayDebt(row.debt);
        setPaying(row);
    }

    return (
        <>
            <div className="relative -mx-2 flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted/60 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50">
                {children}
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                <button
                    type="button"
                    aria-label={`ดูยอดของ ${name ?? "ลูกหนี้"}`}
                    onClick={() => setListOpen(true)}
                    className="absolute inset-0 cursor-pointer rounded-xl outline-none"
                />
            </div>

            <Drawer open={listOpen} onOpenChange={setListOpen} showSwipeHandle>
                <DrawerContent className="data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-2rem)] sm:mx-auto sm:max-w-lg">
                    <DrawerHeader className="flex-row items-center gap-3 md:gap-3 group-data-[swipe-axis=y]/drawer-popup:text-left">
                        <UserAvatar
                            name={name}
                            picture={picture}
                            className="size-11"
                        />
                        <div className="min-w-0 flex-1">
                            <DrawerTitle className="truncate text-lg font-semibold">
                                {name ?? "ไม่ระบุชื่อ"}
                            </DrawerTitle>
                            <DrawerDescription className="truncate">
                                งวดที่ครบกำหนดถึง{thaiMonth(`${month}-01`)}
                            </DrawerDescription>
                        </div>
                    </DrawerHeader>

                    <div className="flex min-h-0 flex-1 touch-auto flex-col gap-3 overflow-y-auto overscroll-contain px-4 pt-1 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] *:shrink-0">
                        {rows.length === 0 ? (
                            <p className="rounded-2xl bg-emerald-50 px-4 py-6 text-center text-sm font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                ชำระครบแล้ว
                            </p>
                        ) : (
                            <>
                                <ul className="grid gap-2">
                                    {rows.map((r) => (
                                        <DueItem
                                            key={r.installment.id}
                                            row={r}
                                            today={today}
                                            onPay={() => pay(r)}
                                        />
                                    ))}
                                </ul>
                                <div className="flex items-center justify-between px-1 text-sm">
                                    <span className="text-muted-foreground">
                                        รวม {rows.length} งวด
                                    </span>
                                    <span className="text-base font-semibold tabular-nums">
                                        {baht(total)}
                                    </span>
                                </div>

                                {rows.length > 1 && (
                                    <Button
                                        size="lg"
                                        onClick={() =>
                                            setPayingAll(
                                                rows.map((r) => r.installment),
                                            )
                                        }
                                    >
                                        <HandCoins data-icon="inline-start" />
                                        รับชำระทั้งหมด
                                    </Button>
                                )}
                                <Button
                                    variant="outline"
                                    size="lg"
                                    onClick={() => setReminding(debts)}
                                >
                                    <MessageCircle data-icon="inline-start" />
                                    ส่งข้อความทวงชำระ
                                </Button>
                            </>
                        )}
                    </div>

                    <DebtRemindDialog
                        debtors={reminding}
                        throughMonth={month}
                        onClose={() => setReminding(null)}
                    />
                    <DebtPayAllDialog
                        name={name}
                        installments={payingAll}
                        onClose={() => setPayingAll(null)}
                    />
                    {payDebt && (
                        <DebtPayDialog
                            debtor={payDebt}
                            installment={paying?.installment ?? null}
                            onClose={() => setPaying(null)}
                        />
                    )}
                </DrawerContent>
            </Drawer>
        </>
    );
}

function DueItem({
    row,
    today,
    onPay,
}: {
    row: DueRow;
    today: string;
    onPay: () => void;
}) {
    const { debt, installment: s } = row;
    const days = daysUntil(s.dueDate, today);
    const next = debt.schedule.find((x) => !x.paid)?.id === s.id;

    return (
        <li className="flex items-center gap-3 rounded-2xl border p-3">
            <DateTile iso={s.dueDate} days={days} />
            <div className="grid min-w-0 flex-1 gap-1">
                <span className="truncate text-sm font-medium">
                    {debt.product?.name ?? debt.loanName}
                </span>
                <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                    งวดที่ {s.no}/{debt.installments}
                    <InstallmentStatusBadge
                        tone={
                            days < 0 ? "overdue" : days === 0 ? "soon" : "wait"
                        }
                        days={days}
                    />
                </span>
            </div>
            <div className="grid shrink-0 justify-items-end gap-1.5">
                <span className="font-semibold tabular-nums">
                    {baht(s.amount)}
                </span>
                <Button
                    size="sm"
                    variant={next ? "default" : "secondary"}
                    onClick={onPay}
                >
                    <HandCoins data-icon="inline-start" />
                    รับชำระ
                </Button>
            </div>
        </li>
    );
}
