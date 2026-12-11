import { UserRound } from "lucide-react";
import {
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from "@/components/ui/empty";

export function DebtorEmpty() {
    return (
        <Empty className="py-18">
            <EmptyHeader>
                <EmptyMedia variant="icon">
                    <UserRound className="size-12" />
                </EmptyMedia>
                <EmptyTitle>ยังไม่มีลูกหนี้</EmptyTitle>
                <EmptyDescription>
                    ลูกหนี้จะปรากฏที่นี่หลังจากเข้าสู่ระบบด้วย LINE
                </EmptyDescription>
            </EmptyHeader>
        </Empty>
    );
}
