import type { MouseEvent } from "react";

export type variantBody = 'striped' | 'default';
export type BodySettings = {
    variant?: variantBody;
    className?: {
        main_container?: string;
    };
    isSelected?: (item: any) => boolean;
    onSelect?: (item: any, multi: boolean) => void;
    onDoubleClick?: (item: any, event: MouseEvent<HTMLDivElement>) => void;
}
