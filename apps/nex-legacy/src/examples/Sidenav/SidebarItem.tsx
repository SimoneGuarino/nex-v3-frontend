import React, { createElement, useMemo } from "react";
import ListItemIcon from "@mui/material/ListItemIcon";
import Icon from "@mui/material/Icon";
import clsx from "clsx";
import { useMaterialUIController } from "../../context/index";

import { MdOutlineFiberNew } from "react-icons/md";

const MdOutlineFiberNewIcon = MdOutlineFiberNew as React.FC<{ size?: number; className?: string }>;

type SidebarItemProps = {
    icon?: React.ReactNode | string;
    label: string;
    active?: boolean;
    depth?: number;
    onClick?: () => void;
    redirect?: string; // Aggiunto per indicare se l'elemento è un redirect
    endAdornment?: React.ReactNode;
    highlight?: boolean; // Aggiunto per evidenziare l'elemento
    isNew?: boolean; // Aggiunto per indicare se l'elemento è nuovo
};

const SidebarItem: React.FC<SidebarItemProps> = ({
    icon,
    label,
    active = false,
    depth = 0,
    onClick,
    endAdornment,
    highlight = false, // Aggiunto per evidenziare l'elemento
    isNew = false, // Aggiunto per indicare se l'elemento è nuovo
    redirect, // Aggiunto per indicare se l'elemento è un redirect
}) => {
    const [controller] = useMaterialUIController();
    const { miniSidenav } = controller;

    const iconNode = useMemo(() => (
        <ListItemIcon
            className={clsx(
                "!min-w-[28px] !min-h-[28px] grid place-items-center rounded-md justify-center",
                "nex-legacy-nav-icon"
            )}
        >
            {typeof icon === "string" ? (
                <Icon className={clsx(active ? "opacity-100" : "opacity-90")}>{icon}</Icon>
            ) : (<>
                {isNew ? <MdOutlineFiberNewIcon size={25} className="mr-2 rounded-md nex-legacy-danger-soft" /> : null}
                {icon ? (
                    <span
                        className="inline-flex items-center h-[25px]"
                    >
                        {createElement(icon as React.ElementType)}
                    </span>
                ) : null}
            </>
            )}
        </ListItemIcon>
    ), [icon, active, isNew]);
    return (
        <div
            role={onClick ? "button" : undefined}
            tabIndex={onClick ? 0 : undefined}
            onKeyDown={(e) => {
                if (!onClick) return;
                if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); }
            }}
            onClick={redirect ? () => window.location.href = redirect : onClick}
            data-tooltip-id="general-sidenav-tooltip"
            data-tooltip-content={miniSidenav ? label : undefined} // tooltip solo se miniSidenav
            className={clsx(
                "flex items-center mx-4 my-[1px] py-[7px] px-2 rounded-md cursor-pointer transition-colors",
                // bordino/indent se child
                depth > 0 && "border-l nex-workspace-border !rounded-l-[0px]",
                depth === 0 && !active && highlight && "border-l-4 nex-legacy-accent-border pl-1.5",
                depth > 0 && (miniSidenav ? "ml-[15px]" : "ml-10"),
                // hover states
                !active && "font-light",
                // evidenziazione soft quando il gruppo è aperto o ha un figlio attivo
                (!active && highlight) && "nex-legacy-nav-highlight",
                "nex-workspace-nav nex-legacy-nav-item",
                active && "nex-workspace-nav-active font-normal",
            )}
        >
            {iconNode}

            <p
                className={clsx(
                    "transition-all text-sm mr-auto text-current",
                    miniSidenav
                        ? "xl:opacity-0 xl:max-w-0 xl:ml-0 xl:h-0"
                        : "xl:opacity-100 xl:max-w-full xl:ml-2"
                )}
            >{label}</p>

            {!miniSidenav && endAdornment}
        </div>
    );
};

export default React.memo(SidebarItem, (a, b) => {
    const keysA = Object.keys(a) as (keyof typeof a)[];
    const keysB = Object.keys(b) as (keyof typeof b)[];
    if (keysA.length !== keysB.length) return false;
    return keysA.every((k) => a[k] === b[k]);
});