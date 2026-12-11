"use client";

import { useMemo, useState } from "react";
import type { DebtItem } from "@/app/actions/debts/debt.types";
import type { DebtorItem } from "@/app/actions/debtors/debtor.types";
import { debtStatus } from "@/components/debt/status-badge";
import { DebtorCard } from "./debtor-card";
import { DebtorDetailDrawer } from "./debtor-detail-drawer";
import { DebtorEmpty } from "./debtor-empty";

type DebtorListProps = {
    users: DebtorItem[];
    debts: DebtItem[];
};

export function DebtorList({ users, debts }: DebtorListProps) {
    const [viewingId, setViewingId] = useState<string | undefined>();
    const [detailOpen, setDetailOpen] = useState(false);

    const debtsByUser = useMemo(() => {
        const map = new Map<string, DebtItem[]>();
        for (const d of debts) {
            const list = map.get(d.userId);
            if (list) list.push(d);
            else map.set(d.userId, [d]);
        }
        return map;
    }, [debts]);

    const totalActive = users.reduce((sum, u) => sum + u.activeDebts, 0);

    const viewing = users.find((u) => u.id === viewingId);

    function openDetail(user: DebtorItem) {
        setViewingId(user.id);
        setDetailOpen(true);
    }

    if (users.length === 0) return <DebtorEmpty />;

    return (
        <>
            <p className="text-sm text-muted-foreground">
                ลูกหนี้ <strong>{users.length}</strong> คน · กำลังผ่อน{" "}
                <strong>{totalActive}</strong> สัญญา
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {users.map((user) => {
                    const statuses = (debtsByUser.get(user.id) ?? []).map(
                        debtStatus,
                    );
                    return (
                        <DebtorCard
                            key={user.id}
                            user={user}
                            overdue={
                                statuses.filter((s) => s === "overdue").length
                            }
                            dueToday={
                                statuses.filter((s) => s === "today").length
                            }
                            onView={openDetail}
                        />
                    );
                })}
            </div>

            <DebtorDetailDrawer
                open={detailOpen && viewing !== undefined}
                onOpenChange={setDetailOpen}
                user={viewing}
                debts={viewing ? (debtsByUser.get(viewing.id) ?? []) : []}
            />
        </>
    );
}
