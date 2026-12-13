import { FDBox } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { LuEraser } from "react-icons/lu";
import { MdFormatIndentIncrease } from "react-icons/md";
import { FaRegSave } from "react-icons/fa";
import { FaPlay } from "react-icons/fa6";
import { IoExpandOutline } from "react-icons/io5";
import { LiaCompressArrowsAltSolid } from "react-icons/lia";
import type { MediaQueryKey } from "../../hooks/useMediaQueryKey";

// ——————————————————————————————————————————————————————————
// TYPES & INTERFACE
// ——————————————————————————————————————————————————————————
interface InternalBarProps {
    mediaQuery: MediaQueryKey;
    onClear?: () => void;
    onFormat?: () => void;
    onSave?: () => void;
    onExecute?: () => void;
    disableClear?: boolean;
    disableFormat?: boolean;
    disableSave?: boolean;
    disableExecute?: boolean;
    saveLoading?: boolean;
    executeLoading?: boolean;
    expandEditor: boolean;
    setExpandEditor: (expandEditor: boolean) => void;
}

// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
/**
 * Barra azioni editor ad-hoc (clear, format, save, execute, expand/collapse).
 * @returns
 */
export function InternalBar({
    mediaQuery,
    onClear,
    onFormat,
    onSave,
    onExecute,
    disableClear = false,
    disableFormat = false,
    disableSave = false,
    disableExecute = false,
    saveLoading = false,
    executeLoading = false,
    expandEditor,
    setExpandEditor,
}: InternalBarProps) {
    return (
        <FDBox
            variant="gradient-simple"
            border={true}
            radius="lg" pad="md"
            className="flex flex-col md:flex-row items-center gap-1 justify-between"
        >
            {expandEditor && (
                <div className="flex items-center gap-2 w-full md:w-fit">
                    <FDButton
                        variant="outline"
                        rightIcon={LuEraser({})}
                        color="neutral"
                        size="small"
                        radius="md"
                        disabled={disableClear}
                        fullWidth={mediaQuery === "sm"}
                        onClick={onClear}
                    >
                        Cancella
                    </FDButton>
                    <FDButton
                        variant="outline"
                        rightIcon={MdFormatIndentIncrease({})}
                        color="neutral"
                        size="small"
                        radius="md"
                        disabled={disableFormat}
                        fullWidth={mediaQuery === "sm"}
                        onClick={onFormat}
                    >
                        Formatta
                    </FDButton>
                </div>
            )}

            <div className={`flex items-center gap-2 w-full  ${!expandEditor ? "justify-end" : "md:w-fit"}`}>
                <FDButton
                    rightIcon={expandEditor ? LiaCompressArrowsAltSolid({}) : IoExpandOutline({})}
                    radius="md"
                    size="small"
                    variant="outline"
                    color="neutral"
                    onClick={expandEditor ? () => setExpandEditor(false) : () => setExpandEditor(true)}
                >
                    {expandEditor ? "Riduci" : "Espandi"}
                </FDButton>
                <FDButton
                    variant="outline"
                    rightIcon={FaRegSave({})}
                    color="neutral"
                    size="small"
                    radius="md"
                    disabled={disableSave || executeLoading}
                    loading={saveLoading}
                    fullWidth={mediaQuery === "sm"}
                    onClick={onSave}
                >
                    Salva
                </FDButton>
                <FDButton
                    variant="solid"
                    rightIcon={FaPlay({})}
                    color="secondary"
                    size="small"
                    radius="md"
                    disabled={disableExecute || saveLoading}
                    loading={executeLoading}
                    fullWidth={mediaQuery === "sm"}
                    onClick={onExecute}
                >
                    Esegui
                </FDButton>
            </div>
        </FDBox>
    );
}

export default InternalBar;
