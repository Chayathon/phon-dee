import { Suspense } from "react";
import { listDebts, listUsers } from "@/app/actions/debts/debt.queries";
import { listLoans } from "@/app/actions/loans/loan.queries";
import { DebtList } from "./_components/debt-list";
import { DebtsSkeleton } from "./_components/debts-skeleton";

async function Debts() {
    const [debtors, users, loans] = await Promise.all([
        listDebts(),
        listUsers(),
        listLoans(),
    ]);
    return <DebtList debtors={debtors} users={users} loans={loans} />;
}

export default function DebtsPage() {
    return (
        <div className="flex flex-col gap-4 p-4">
            <Suspense fallback={<DebtsSkeleton />}>
                <Debts />
            </Suspense>
        </div>
    );
}
