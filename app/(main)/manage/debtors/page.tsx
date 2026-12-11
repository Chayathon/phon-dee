import { Suspense } from "react";
import { listDebts } from "@/app/actions/debts/debt.queries";
import { listDebtors } from "@/app/actions/debtors/debtor.queries";
import { DebtorList } from "./_components/debtor-list";
import { DebtorsSkeleton } from "./_components/debtors-skeleton";

async function Debtors() {
    const [users, debts] = await Promise.all([
        listDebtors(),
        listDebts(),
    ]);
    return <DebtorList users={users} debts={debts} />;
}

export default function DebtorsPage() {
    return (
        <div className="flex flex-col gap-4 p-4">
            <Suspense fallback={<DebtorsSkeleton />}>
                <Debtors />
            </Suspense>
        </div>
    );
}
