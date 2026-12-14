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
            className=" nex-op-doc-query-token border"
        >
            {`{{${paramName}}}`}
        </FDButton>
    );
}

export default Tag;
