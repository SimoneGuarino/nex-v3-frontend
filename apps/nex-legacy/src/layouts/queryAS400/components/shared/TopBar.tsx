import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDInput } from "@nex/fd-ui";
import { FDSwitch } from "@nex/fd-ui";
import { BsDatabase } from "react-icons/bs";
import { RiResetLeftLine } from "react-icons/ri";
import { IoIosSearch } from "react-icons/io";

// ——————————————————————————————————————————————————————————
// ICONS
// ——————————————————————————————————————————————————————————
const DBIcon = BsDatabase as React.FC<{ size?: number; className?: string }>;

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface TopBarProps {
    activeView: "saved" | "adhoc";
    canAdhoc: boolean;
    onChangeView: (v: "saved" | "adhoc") => void;
    filter: string;
    onFilterChange: (v: string) => void;
}

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * TopBar Query AS400:
 * - switch vista salvate/editor
 * - reset e ricerca query salvate
 * @returns
 */
export function TopBar({
    activeView,
    canAdhoc,
    onChangeView,
    filter,
    onFilterChange,
}: TopBarProps) {
    // true quando e attiva la vista editor ad-hoc
    const isEditor = activeView === "adhoc";

    return (
        <FDBox
            radius="lg"
            pad="sm"
            variant="gradient"
            className="flex flex-col lg:flex-row justify-between lg:items-center sticky top-0 z-2 gap-1"
        >
            <div className="flex w-full lg:w-fit justify-between lg:justify-start items-center gap-6">
                <div className="p-2 rounded-xl bg-[#5442f5] flex items-center justify-center text-white">
                    <DBIcon size={24} />
                </div>

                {/* switch per cambiare tab matched/unmatched */}
                <FDBox variant="gradient-simple" border={true} radius="md" pad="sm" className="flex items-center gap-4 w-max text-[0.8em]">
                    <span
                        className={`text-sm font-medium ${!isEditor ? "text-neutral-800 dark:text-neutral-200" : "text-neutral-500"
                            }`}
                    >
                        Salvate
                    </span>
                    <FDSwitch
                        checked={isEditor}
                        onChange={(nextChecked) => onChangeView(nextChecked ? "adhoc" : "saved")}
                        disabled={!canAdhoc}
                        ariaLabel="Passa a editor query diretta"
                    />
                    <span
                        className={`text-sm font-medium ${isEditor
                            ? "text-neutral-900 dark:text-neutral-200"
                            : "text-neutral-500"
                            }`}
                    >
                        Editor
                    </span>
                </FDBox>
            </div>
            {!isEditor && (
                <div className="w-full lg:max-w-[400px] flex justify-end items-center gap-2">
                    <FDButton
                        size="small"
                        variant="outline"
                        color="neutral"
                        radius="md"
                        rightIcon={RiResetLeftLine({})}
                        onClick={() => onFilterChange("")}
                        disabled={!filter.trim()}
                        dataTour="queriesAS400-topbar-reset"
                    >
                        Reset
                    </FDButton>

                    <FDInput
                        size="xs"
                        radius="md"
                        leftIcon={IoIosSearch({})}
                        type="text"
                        placeholder={canAdhoc ? "Cerca tra le query salvate..." : "Cerca tra i report salvati..."}
                        value={filter}
                        onChange={(e) => onFilterChange(e.target.value)}
                        data-tour="queriesAS400-topbar-search"
                    />

                </div>
            )}

        </FDBox>
    );
}

export default TopBar;
