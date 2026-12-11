import { Suspense } from "react";
import { listDebtors } from "@/app/actions/debtors/debtor.queries";
import { listUserItems } from "@/app/actions/users/user.queries";
import { UserList } from "./_components/user-list";
import { UsersSkeleton } from "./_components/users-skeleton";

async function Users() {
    const [users, debtors] = await Promise.all([
        listUserItems(),
        listDebtors(),
    ]);
    return <UserList users={users} debtors={debtors} />;
}

export default function UsersPage() {
    return (
        <div className="flex flex-col gap-4 p-4">
            <Suspense fallback={<UsersSkeleton />}>
                <Users />
            </Suspense>
        </div>
    );
}
