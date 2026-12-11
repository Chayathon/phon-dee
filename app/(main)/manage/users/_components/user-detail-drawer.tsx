"use client";

import { useState } from "react";
import {
    Banknote,
    CircleAlert,
    FileText,
    HandCoins,
    ShoppingBag,
    Wallet,
} from "lucide-react";
import type { DebtorItem } from "@/app/actions/debtors/debtor.types";
import type { UserItem } from "@/app/actions/users/user.types";
import { InstallmentProgress } from "@/components/debt/installment-progress";
import { NextDueLine } from "@/components/debt/next-due-line";
import { DebtStatusBadge, debtStatus } from "@/components/debt/status-badge";
import { type DetailItem, DetailGrid } from "@/components/detail-grid";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerHeader,
    DrawerTitle,
} from "@/components/ui/drawer";
import { thaiDate } from "@/lib/date";
import { baht, percent } from "@/lib/format";
import { DebtorDetailDrawer } from "../../debtors/_components/debtor-detail-drawer";

type UserDetailDrawerProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    user: UserItem | undefined;
    debts: DebtorItem[];
};

export function UserDetailDrawer({
    open,
    onOpenChange,
    user,
    debts,
}: UserDetailDrawerProps) {
    const [viewingId, setViewingId] = useState<string | undefined>();
    const [debtOpen, setDebtOpen] = useState(false);

    if (!user) return null;

    const viewing = debts.find((d) => d.id === viewingId);
    const active = debts.filter((d) => d.status === "ACTIVE");
    const done = debts.filter((d) => d.status === "PAID");
    const overdueAmount = active
        .flatMap((d) => d.schedule)
        .filter((s) => s.overdue)
        .reduce((sum, s) => sum + s.amount, 0);

    const summary: DetailItem[] = [
        {
            label: "สัญญาที่กำลังผ่อน",
            value: `${active.length} สัญญา`,
            icon: FileText,
        },
        {
            label: "ยอดคงเหลือรวม",
            value: baht(active.reduce((sum, d) => sum + d.remaining, 0)),
            icon: Wallet,
        },
        {
            label: "ชำระแล้วรวม",
            value: baht(debts.reduce((sum, d) => sum + d.paidAmount, 0)),
            icon: HandCoins,
        },
        {
            label: "ค้างชำระ",
            value: baht(overdueAmount),
            icon: CircleAlert,
        },
    ];

    function openDebt(debt: DebtorItem) {
        setViewingId(debt.id);
        setDebtOpen(true);
    }

    return (
        <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
            <DrawerContent className="data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-2rem)] sm:mx-auto sm:max-w-lg">
                <DrawerHeader className="flex-row items-center gap-3 md:gap-3 group-data-[swipe-axis=y]/drawer-popup:text-left">
                    <UserAvatar
                        name={user.name}
                        picture={user.picture}
                        className="size-11"
                    />
                    <div className="min-w-0 flex-1">
                        <DrawerTitle className="truncate text-lg font-semibold">
                            {user.name ?? "ไม่ระบุชื่อ"}
                        </DrawerTitle>
                        <DrawerDescription className="truncate">
                            เข้าร่วมเมื่อ {thaiDate(user.createdAt)}
                        </DrawerDescription>
                    </div>
                    {user.role === "ADMIN" && (
                        <Badge variant="outline">ผู้ดูแล</Badge>
                    )}
                </DrawerHeader>

                <div className="flex min-h-0 flex-1 touch-auto flex-col gap-4 overflow-y-auto overscroll-contain px-4 pt-1 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] *:shrink-0">
                    <DetailGrid items={summary} />

                    {debts.length === 0 ? (
                        <p className="rounded-2xl border border-dashed py-10 text-center text-sm text-muted-foreground">
                            ยังไม่มีสัญญาผ่อนชำระ
                        </p>
                    ) : (
                        <>
                            <DebtSection
                                title="กำลังผ่อน"
                                debts={active}
                                onView={openDebt}
                            />
                            <DebtSection
                                title="ผ่อนครบแล้ว"
                                debts={done}
                                onView={openDebt}
                            />
                        </>
                    )}
                </div>

                <DebtorDetailDrawer
                    open={debtOpen && viewing !== undefined}
                    onOpenChange={setDebtOpen}
                    debtor={viewing}
                />
            </DrawerContent>
        </Drawer>
    );
}

function DebtSection({
    title,
    debts,
    onView,
}: {
    title: string;
    debts: DebtorItem[];
    onView: (debt: DebtorItem) => void;
}) {
    if (debts.length === 0) return null;

    return (
        <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-muted-foreground">
                {title} · {debts.length}
            </h3>
            <ul className="flex flex-col gap-2">
                {debts.map((debt) => {
                    const status = debtStatus(debt);
                    return (
                        <li key={debt.id}>
                            <button
                                type="button"
                                onClick={() => onView(debt)}
                                className="flex w-full cursor-pointer flex-col gap-3 rounded-2xl border p-3.5 text-left outline-none transition-colors hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            >
                                <div className="flex items-start gap-2">
                                    {debt.product ? (
                                        <ShoppingBag className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                    ) : (
                                        <Banknote className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                    )}
                                    <div className="min-w-0 flex-1">
                                        {debt.product ? (
                                            <p className="truncate font-medium">
                                                {debt.product.name}
                                            </p>
                                        ) : (
                                            <p className="truncate font-medium">
                                                <span className="font-semibold tabular-nums">
                                                    {baht(debt.amount)}
                                                </span>
                                            </p>
                                        )}
                                        <p className="truncate text-xs text-muted-foreground">
                                            {debt.product
                                                ? `${debt.loanName} · ${baht(debt.amount)}`
                                                : debt.loanName}
                                        </p>
                                    </div>
                                    <DebtStatusBadge status={status} />
                                </div>
                                <div className="flex items-end justify-between gap-3">
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            คงเหลือ
                                        </p>
                                        <p className="text-lg font-bold tabular-nums">
                                            {baht(debt.remaining)}
                                        </p>
                                    </div>
                                    <div className="text-right text-sm">
                                        <NextDueLine
                                            status={status}
                                            nextDue={debt.nextDue}
                                        />
                                    </div>
                                </div>
                                <InstallmentProgress
                                    value={percent(
                                        debt.paidCount,
                                        debt.installments,
                                    )}
                                    label={`ชำระแล้ว ${debt.paidCount}/${debt.installments} งวด`}
                                />
                            </button>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
