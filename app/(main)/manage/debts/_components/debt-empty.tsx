import { Users } from "lucide-react";
import {
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from "@/components/ui/empty";

export function DebtEmpty() {
    return (
        <Empty className="py-18">
            <EmptyHeader>
                <EmptyMedia variant="icon">
                    <Users className="size-12" />
                </EmptyMedia>
                <EmptyTitle>ยังไม่มีรายการหนี้</EmptyTitle>
                <EmptyDescription>
                    กดปุ่ม + เพื่อเพิ่มรายการหนี้รายการแรก
                </EmptyDescription>
            </EmptyHeader>
        </Empty>
    );
}
