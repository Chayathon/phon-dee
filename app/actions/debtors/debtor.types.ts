export type UserRole = "USER" | "ADMIN";

export type DebtorItem = {
    id: string;
    name: string | null;
    picture: string | null;
    role: UserRole;
    createdAt: string;
    activeDebts: number;
    totalDebts: number;
};
