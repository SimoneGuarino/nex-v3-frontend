import React from "react";
import {FDButton, type FDButtonProps } from "@nex/fd-ui";

export type SectionActionButtonProps = FDButtonProps;

export const SectionActionButton: React.FC<SectionActionButtonProps> = ({
    className,
    children,
    onClick,
    disabled,
    rightIcon
}) => (
    <FDButton
        variant="outline"
        onClick={onClick}
        radius="xl"
        color="neutral"
        size="small"
        className={className}
        disabled={disabled}
        rightIcon={rightIcon}
    >
        {children}
    </FDButton>
);

