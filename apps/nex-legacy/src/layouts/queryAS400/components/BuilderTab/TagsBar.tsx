import { FDBox } from "@nex/fd-ui";
import Tag from "./Tag";

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface TagsBarProps {
    paramNames: string[];
    onTagClick?: (paramName: string) => void;
}

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Barra token parametri disponibile nel builder ad-hoc.
 * Cliccando un tag inserisce il placeholder nel SQL editor.
 * @returns
 */
export function TagsBar({ paramNames, onTagClick }: TagsBarProps) {
    return (
        <FDBox
            pad="sm"
            radius="lg"
            variant="gradient-simple"
            border={true}
            className="flex flex-col lg:flex-row gap-2 max-h-[150px]"
        >
            <div className="flex flex-1 flex-wrap items-center gap-2 overflow-y-auto">
                {paramNames.length > 0 ? (
                    paramNames.map((paramName) => (
                        <Tag
                            key={paramName}
                            paramName={paramName}
                            onClick={onTagClick}
                        />
                    ))
                ) : (
                    <span className="text-xs text-neutral-500 dark:text-neutral-400">
                        Ancora nessun parametro disponibile
                    </span>
                )}
            </div>
        </FDBox>
    );
}

export default TagsBar;
