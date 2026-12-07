"use client";

import { useState } from "react";
import { ArrowLeft, ChevronRight, Search } from "lucide-react";
import type {
    DebtorItem,
    UserOption,
} from "@/app/actions/debtors/debtor.types";
import type { LoanItem } from "@/app/actions/loans/loan.types";
import { LOAN_TYPE_LABELS, LOAN_TYPES } from "@/lib/constants/loan";
import { cn } from "@/lib/utils";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerHeader,
    DrawerTitle,
} from "@/components/ui/drawer";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from "@/components/ui/input-group";
import {
    Stepper,
    StepperIndicator,
    StepperItem,
    StepperSeparator,
    StepperTitle,
    StepperTrigger,
} from "@/components/ui/stepper";
import { LoanSummary } from "./loan-summary";
import { PayLaterDetailsStep } from "./pay-later-details-step";
import { StandardLoanDetailsStep } from "./standard-loan-details-step";

type DebtorFormDrawerProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    debtor?: DebtorItem;
    users: UserOption[];
    loans: LoanItem[];
};

export function DebtorFormDrawer({
    open,
    onOpenChange,
    debtor,
    users,
    loans,
}: DebtorFormDrawerProps) {
    return (
        <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
            <DrawerContent>
                <DebtorWizard
                    key={debtor?.id ?? "new"}
                    debtor={debtor}
                    users={users}
                    loans={loans}
                    onDone={() => onOpenChange(false)}
                />
            </DrawerContent>
        </Drawer>
    );
}

const STEP_TITLES = ["เลือกผู้ใช้งาน", "เลือกสินเชื่อ", "กรอกรายละเอียด"];

function DebtorWizard({
    debtor,
    users,
    loans,
    onDone,
}: Omit<DebtorFormDrawerProps, "open" | "onOpenChange"> & {
    onDone: () => void;
}) {
    const [step, setStep] = useState(debtor ? 3 : 1);
    const [user, setUser] = useState<UserOption | undefined>(
        debtor
            ? {
                  id: debtor.userId,
                  name: debtor.userName,
                  picture: debtor.userPicture,
              }
            : undefined,
    );
    const [loan, setLoan] = useState<LoanItem | undefined>(
        debtor ? loans.find((l) => l.id === debtor.loanId) : undefined,
    );

    return (
        <>
            <DrawerHeader>
                <DrawerTitle>
                    {debtor ? "แก้ไขลูกหนี้" : "เพิ่มลูกหนี้ใหม่"}
                </DrawerTitle>
                <DrawerDescription className={debtor ? undefined : "sr-only"}>
                    {debtor
                        ? `${debtor.userName ?? ""} · ${debtor.loanName}`
                        : `ขั้นตอนที่ ${step}/3 · ${STEP_TITLES[step - 1]}`}
                </DrawerDescription>
                {!debtor && (
                    <Stepper
                        value={step}
                        onValueChange={setStep}
                        aria-label="ขั้นตอนการเพิ่มลูกหนี้"
                        className="pt-3"
                    >
                        {STEP_TITLES.map((title, i) => (
                            <StepperItem
                                key={title}
                                step={i + 1}
                                disabled={i + 1 > step}
                            >
                                <StepperTrigger>
                                    <StepperIndicator />
                                    <StepperTitle>{title}</StepperTitle>
                                </StepperTrigger>
                                <StepperSeparator />
                            </StepperItem>
                        ))}
                    </Stepper>
                )}
            </DrawerHeader>

            {step === 1 && (
                <UserStep
                    users={users}
                    onSelect={(u) => {
                        setUser(u);
                        setStep(2);
                    }}
                />
            )}
            {step === 2 && (
                <LoanStep
                    user={user}
                    loans={loans.filter((l) => l.active)}
                    onBack={() => setStep(1)}
                    onSelect={(l) => {
                        setLoan(l);
                        setStep(3);
                    }}
                />
            )}
            {step === 3 && user && loan?.type === "PAY_LATER" && (
                <PayLaterDetailsStep
                    debtor={debtor}
                    user={user}
                    loan={loan}
                    onBack={debtor ? undefined : () => setStep(2)}
                    onDone={onDone}
                />
            )}
            {step === 3 && user && loan && loan.type !== "PAY_LATER" && (
                <StandardLoanDetailsStep
                    debtor={debtor}
                    user={user}
                    loan={loan}
                    onBack={debtor ? undefined : () => setStep(2)}
                    onDone={onDone}
                />
            )}
            {step === 3 && user && !loan && (
                <p className="p-4 text-sm text-destructive">
                    ไม่พบสินเชื่อของลูกหนี้รายนี้
                </p>
            )}
        </>
    );
}

function UserStep({
    users,
    onSelect,
}: {
    users: UserOption[];
    onSelect: (user: UserOption) => void;
}) {
    const [query, setQuery] = useState("");
    const q = query.trim().toLowerCase();
    const filtered = users.filter((u) =>
        (u.name ?? "").toLowerCase().includes(q),
    );

    return (
        <div className="flex min-h-0 flex-col gap-3 p-4">
            <InputGroup>
                <InputGroupAddon>
                    <Search />
                </InputGroupAddon>
                <InputGroupInput
                    type="search"
                    placeholder="ค้นหาชื่อผู้ใช้งาน"
                    aria-label="ค้นหาชื่อผู้ใช้งาน"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />
            </InputGroup>
            <div className="flex min-h-0 flex-col gap-1 overflow-y-auto">
                {filtered.length === 0 && (
                    <Empty className="p-6">
                        <EmptyHeader>
                            <EmptyTitle className="text-sm font-normal text-muted-foreground">
                                ไม่พบผู้ใช้งาน
                            </EmptyTitle>
                        </EmptyHeader>
                    </Empty>
                )}
                {filtered.map((u) => (
                    <button
                        key={u.id}
                        type="button"
                        onClick={() => onSelect(u)}
                        className="flex items-center gap-3 rounded-xl p-2 text-left hover:bg-muted"
                    >
                        <UserAvatar name={u.name} picture={u.picture} />
                        <span className="truncate">
                            {u.name ?? "ไม่ระบุชื่อ"}
                        </span>
                    </button>
                ))}
            </div>
        </div>
    );
}

// Smallest amount a new debt on this loan can draw; below it the loan can't be used.
function minDraw(loan: LoanItem) {
    return loan.type === "PAY_LATER" ? 0.01 : loan.minAmount;
}

function LoanStep({
    user,
    loans,
    onBack,
    onSelect,
}: {
    user?: UserOption;
    loans: LoanItem[];
    onBack: () => void;
    onSelect: (loan: LoanItem) => void;
}) {
    const groups = LOAN_TYPES.map((type) => ({
        type,
        loans: loans
            .filter((l) => l.type === type)
            .sort(
                (a, b) =>
                    Number(a.availableAmount < minDraw(a)) -
                    Number(b.availableAmount < minDraw(b)),
            ),
    })).filter((g) => g.loans.length > 0);
    const showHeadings = groups.length > 1;

    return (
        <div className="flex min-h-0 flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
                <Button variant="ghost" size="sm" onClick={onBack}>
                    <ArrowLeft /> ย้อนกลับ
                </Button>
                {user && (
                    <span className="flex min-w-0 items-center gap-2 rounded-full bg-muted py-1 pr-3 pl-1 text-sm">
                        <UserAvatar
                            name={user.name}
                            picture={user.picture}
                            className="size-6"
                        />
                        <span className="truncate">
                            {user.name ?? "ไม่ระบุชื่อ"}
                        </span>
                    </span>
                )}
            </div>

            <div className="flex min-h-0 flex-col gap-4 overflow-y-auto">
                {groups.length === 0 && (
                    <Empty className="p-6">
                        <EmptyHeader>
                            <EmptyTitle className="text-sm font-normal text-muted-foreground">
                                ไม่มีสินเชื่อที่เปิดใช้งาน
                            </EmptyTitle>
                        </EmptyHeader>
                    </Empty>
                )}
                {groups.map((g) => (
                    <section key={g.type} className="grid gap-2">
                        {showHeadings && (
                            <h3 className="px-1 text-xs font-medium text-muted-foreground">
                                {LOAN_TYPE_LABELS[g.type]}
                            </h3>
                        )}
                        {g.loans.map((l) => (
                            <LoanOption
                                key={l.id}
                                loan={l}
                                onSelect={() => onSelect(l)}
                            />
                        ))}
                    </section>
                ))}
            </div>
        </div>
    );
}

function LoanOption({
    loan,
    onSelect,
}: {
    loan: LoanItem;
    onSelect: () => void;
}) {
    const exhausted = loan.availableAmount < minDraw(loan);

    return (
        <button
            type="button"
            onClick={onSelect}
            disabled={exhausted}
            className="group flex items-center gap-3 rounded-2xl border p-3 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none"
        >
            <LoanSummary loan={loan} exhausted={exhausted} />
            <ChevronRight
                aria-hidden
                className={cn(
                    "size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5",
                    exhausted && "invisible",
                )}
            />
        </button>
    );
}
