"use client";

import { useMemo, useState } from "react";
import type { DebtorItem } from "@/app/actions/debtors/debtor.types";
import type { UserItem } from "@/app/actions/users/user.types";
import { debtStatus } from "@/components/debt/status-badge";
import { UserCard } from "./user-card";
import { UserDetailDrawer } from "./user-detail-drawer";
import { UserEmpty } from "./user-empty";

type UserListProps = {
    users: UserItem[];
    debtors: DebtorItem[];
};

export function UserList({ users, debtors }: UserListProps) {
    const [viewingId, setViewingId] = useState<string | undefined>();
    const [detailOpen, setDetailOpen] = useState(false);

    const debtsByUser = useMemo(() => {
        const map = new Map<string, DebtorItem[]>();
        for (const d of debtors) {
            const list = map.get(d.userId);
            if (list) list.push(d);
            else map.set(d.userId, [d]);
        }
        return map;
    }, [debtors]);

    const totalActive = users.reduce((sum, u) => sum + u.activeDebts, 0);

    const viewing = users.find((u) => u.id === viewingId);

    function openDetail(user: UserItem) {
        setViewingId(user.id);
        setDetailOpen(true);
    }

    if (users.length === 0) return <UserEmpty />;

    return (
        <>
            <p className="text-sm text-muted-foreground">
                ผู้ใช้ <strong>{users.length}</strong> คน · กำลังผ่อน{" "}
                <strong>{totalActive}</strong> สัญญา
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {users.map((user) => {
                    const statuses = (debtsByUser.get(user.id) ?? []).map(
                        debtStatus,
                    );
                    return (
                        <UserCard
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

            <UserDetailDrawer
                open={detailOpen && viewing !== undefined}
                onOpenChange={setDetailOpen}
                user={viewing}
                debts={viewing ? (debtsByUser.get(viewing.id) ?? []) : []}
            />
        </>
    );
}
