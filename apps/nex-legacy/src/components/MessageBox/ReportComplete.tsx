import React, { forwardRef, useCallback } from "react";
import { FDSnackbar } from "@nex/fd-ui";
import { CustomContentProps } from "./types";
import useSnackbar from "./useSnackbar";
import { formatDistanceToNow } from "date-fns";
import { it } from 'date-fns/locale';

interface ReportCompleteProps extends CustomContentProps {
    allowDownload?: boolean;
    title?: string;
    type: 'success' | 'info' | 'error' | 'warning';
    date: Date;
}
const ReportComplete = forwardRef<HTMLDivElement, ReportCompleteProps>(({ id, ...props }, ref) => {
    const { closeSnackbar } = useSnackbar();
    const handleDismiss = useCallback(() => closeSnackbar(id), [id, closeSnackbar]);
    const action = typeof props.action === 'function' ? props.action(id) : props.action;
    return <FDSnackbar ref={ref} tone={props.type && props.type !== 'info' ? props.type : props.tone === 'ai' ? 'ai' : 'info'} title={props.title || 'Nex Dashboard'}
        message={props.message} metadata={formatDistanceToNow(props.date, { locale: it }) + " fa"}
        hideIcon={props.hideIconVariant} action={action} progress={props.progress}
        className={props.className} style={props.style} onDismiss={handleDismiss} />;
});
ReportComplete.displayName = "ReportComplete";
export default ReportComplete;
