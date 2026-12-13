import { FDButton } from "@nex/fd-ui";

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface TagProps {
    paramName: string;
    onClick?: (paramName: string) => void;
    disabled?: boolean;
}

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Tag token cliccabile del tipo `{{paramName}}` da inserire nel SQL.
 * @returns
 */
export function Tag({ paramName, onClick, disabled = false }: TagProps) {
    return (
        <FDButton
            radius="md"
            size="small"
            variant="soft"
            color="transparent"
            disabled={disabled}
            onClick={() => onClick?.(paramName)}
            className=" bg-blue-100/50 dark:bg-blue-800/10 !text-blue-400 dark:text-blue-400 border border-blue-300 dark:border-blue-400"
        >
            {`{{${paramName}}}`}
        </FDButton>
    );
}

export default Tag;
