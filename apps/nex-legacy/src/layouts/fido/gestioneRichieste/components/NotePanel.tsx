import { Backdrop, Card, Divider, IconButton, Stack, Typography } from "@mui/material";
import { PopupInfo } from "components/PopupInfo";
import { icon_close, icon_info } from "config/icons";
import MinLoader from "../../../../minLoader";
import { MainTheme } from "assets/settingsTheme";
import { RichTextEditor } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { FDBox } from "@nex/fd-ui";
import { FDBackdrop } from "@nex/fd-ui";
import { FDDialog } from "@nex/fd-ui";

interface NotePanelProps {
    status: boolean;
    handleComments: string;
    onSendLoad: boolean;
    ChangePanelStatus: () => void;
    Send: () => void;
    ChangeComments: (e: string) => void;
}
export const NotePanel: React.FC<NotePanelProps> = ({
    status,
    handleComments,
    onSendLoad,
    ChangePanelStatus,
    Send,
    ChangeComments,
}) => {
    const palette = MainTheme().palette;

    return (
        <FDDialog open={status} onClose={ChangePanelStatus} title="Completa la Richiesta" size="2xl"
            customActions={
                <div className="flex w-full items-center justify-end gap-2">
                    <FDButton variant="outline" color="error" onClick={ChangePanelStatus}>
                        Annulla
                    </FDButton>
                    <FDButton color="primary" loading={onSendLoad} onClick={Send}>
                        Conferma
                    </FDButton>
                </div>
            }
        >
            {!onSendLoad ? (
                <RichTextEditor
                    value={handleComments || ""}
                    onChange={(html: string) => ChangeComments(html)}
                    placeholder="Scrivi il messaggio…"
                    className="w-full h-full"
                    debounceMs={120}
                    actions={[
                        "bold",
                        "italic",
                        "underline",
                        "strike",
                        "h1",
                        "h2",
                        "ul",
                        "ol",
                        "quote",
                        "code",
                        "link",
                        "clear",
                    ]}
                />
            ) : (
                <MinLoader sx={{ width: 40, mt: "auto", mb: "auto" }} />
            )}
        </FDDialog>
    );
};
