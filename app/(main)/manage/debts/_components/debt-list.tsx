"use client";

import { useState } from "react";
import { MessagesSquare, Plus, Send, X } from "lucide-react";
import { Fab } from "@/components/fab";
import { Button } from "@/components/ui/button";
import type {
    DebtItem,
    UserOption,
} from "@/app/actions/debts/debt.types";
import type { LoanItem } from "@/app/actions/loans/loan.types";
import { baht } from "@/lib/format";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { summarizeReminders } from "../lib/remind-summary";
import { DebtRemindDialog } from "./debt-remind-dialog";
import { DebtCard } from "./debt-card";
import { DebtDeleteDialog } from "./debt-delete-dialog";
import { DebtDetailDrawer } from "./debt-detail-drawer";
import { DebtEmpty } from "./debt-empty";
import { DebtFormDrawer } from "./debt-form-drawer";

type DebtListProps = {
    debtors: DebtItem[];
    users: UserOption[];
    loans: LoanItem[];
};

export function DebtList({ debtors, users, loans }: DebtListProps) {
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editing, setEditing] = useState<DebtItem | undefined>();
    const [deleting, setDeleting] = useState<DebtItem | null>(null);
    const [reminding, setReminding] = useState<DebtItem[] | null>(null);

    const [viewingId, setViewingId] = useState<string | undefined>();
    const [detailOpen, setDetailOpen] = useState(false);
    const viewing = debtors.find((d) => d.id === viewingId);

    const [selecting, setSelecting] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

    const remindable = debtors.filter((d) => d.status === "ACTIVE");
    const selected = remindable.filter((d) => selectedIds.has(d.id));
    const summary = summarizeReminders(selected);
    const allSelected =
        remindable.length > 0 && selected.length === remindable.length;

    function toggleSelect(debtor: DebtItem) {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (!next.delete(debtor.id)) next.add(debtor.id);
            return next;
        });
    }

    function toggleAll() {
        setSelectedIds(
            allSelected ? new Set() : new Set(remindable.map((d) => d.id)),
        );
    }

    function exitSelecting() {
        setSelecting(false);
        setSelectedIds(new Set());
    }

    function remindOne(debtor: DebtItem) {
        if (summarizeReminders([debtor]).groups.length > 0) {
            setReminding([debtor]);
            return;
        }
        toast.add({
            title: "ยังไม่มีงวดที่ครบกำหนด",
            description: "ส่งข้อความทวงชำระได้เมื่อมีงวดถึงกำหนดหรือเลยกำหนดแล้ว",
            type: "info",
        });
    }

    function openDetail(debtor: DebtItem) {
        setViewingId(debtor.id);
        setDetailOpen(true);
    }

    function openDrawer(debtor?: DebtItem) {
        setEditing(debtor);
        setDrawerOpen(true);
    }

    return (
        <>
            {remindable.length > 0 && (
                <div className="flex items-center justify-end gap-2">
                    {selecting ? (
                        <>
                            <span className="mr-auto text-sm text-muted-foreground">
                                เลือกแล้ว {selected.length} รายการ
                            </span>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={toggleAll}
                            >
                                {allSelected ? "ล้างที่เลือก" : "เลือกทั้งหมด"}
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={exitSelecting}
                            >
                                <X />
                                ยกเลิก
                            </Button>
                        </>
                    ) : (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelecting(true)}
                        >
                            <MessagesSquare />
                            ส่งข้อความหลายรายการ
                        </Button>
                    )}
                </div>
            )}

            {debtors.length === 0 ? (
                <DebtEmpty />
            ) : (
                <div
                    className={cn(
                        "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3",
                        selecting && "pb-24",
                    )}
                >
                    {debtors.map((debtor) => (
                        <DebtCard
                            key={debtor.id}
                            debtor={debtor}
                            onView={openDetail}
                            onEdit={openDrawer}
                            onDelete={setDeleting}
                            onRemind={remindOne}
                            selecting={selecting}
                            selected={selectedIds.has(debtor.id)}
                            onToggleSelect={toggleSelect}
                        />
                    ))}
                </div>
            )}

            {selecting ? (
                <div className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 rounded-2xl border bg-background p-3 shadow-lg lg:bottom-6 lg:left-auto lg:right-6 lg:w-96">
                    <div className="grid min-w-0 flex-1">
                        <span className="text-xs text-muted-foreground">
                            {summary.groups.length} คน · {summary.items} รายการ
                        </span>
                        <span className="text-lg font-bold tabular-nums">
                            {baht(summary.total)}
                        </span>
                    </div>
                    <Button
                        disabled={selected.length === 0}
                        onClick={() => setReminding(selected)}
                    >
                        <Send data-icon="inline-start" />
                        ส่งข้อความ
                    </Button>
                </div>
            ) : (
                <Fab label="เพิ่มรายการหนี้" onClick={() => openDrawer()}>
                    <Plus className="size-6" />
                </Fab>
            )}

            <DebtFormDrawer
                open={drawerOpen}
                onOpenChange={setDrawerOpen}
                debtor={editing}
                users={users}
                loans={loans}
            />

            <DebtDetailDrawer
                open={detailOpen && viewing !== undefined}
                onOpenChange={setDetailOpen}
                debtor={viewing}
            />

            <DebtDeleteDialog
                debtor={deleting}
                onClose={() => setDeleting(null)}
            />

            <DebtRemindDialog
                debtors={reminding}
                onClose={() => setReminding(null)}
                onSent={() => selecting && exitSelecting()}
            />
        </>
    );
}
