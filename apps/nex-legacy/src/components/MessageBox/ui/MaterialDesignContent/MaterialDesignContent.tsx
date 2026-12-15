import React, { memo, forwardRef } from 'react';
import clsx from 'clsx';
import { FDSnackbar, type FDSnackbarTone } from '@nex/fd-ui';
import { CustomContentProps } from '../../types';
import { ComponentClasses } from '../../utils/styles';
import defaultIconVariants from '../../utils/defaultIconVariants';
import useSnackbar from '../../useSnackbar';

const MaterialDesignContent = forwardRef<HTMLDivElement, CustomContentProps>((props, forwardedRef) => {
    const { id, message, title, type, tone, progress, action: componentOrFunctionAction, iconVariant, variant, hideIconVariant, style, className } = props;
    const { closeSnackbar } = useSnackbar();
    const semanticTone: FDSnackbarTone = variant === 'success' || variant === 'error' || variant === 'warning' ? variant
        : tone === 'ai' && (!type || type === 'info') ? 'ai'
        : variant === 'info' ? 'info' : type ?? 'default';
    const icon = iconVariant[variant];
    // Keep explicit caller-provided nodes; built-in icons now come from FD UI.
    const customIcon = icon !== defaultIconVariants[variant] ? icon ?? null : undefined;
    let action = componentOrFunctionAction;
    if (typeof action === 'function') {
        action = action(id);
    }
    // The audited MEPA helper already supplies a keyed close action.
    const mepaDismiss = Boolean(action && className?.split(/\s+/).includes('nex-op-mepa-snackbar'));
    return <FDSnackbar ref={forwardedRef} tone={semanticTone} title={title} message={message} progress={progress}
        icon={customIcon} hideIcon={hideIconVariant} style={style}
        className={clsx(ComponentClasses.MuiContent, ComponentClasses.MuiContentVariant(variant), className)}
        action={mepaDismiss ? undefined : action} trailingAction={mepaDismiss ? action : undefined}
        onDismiss={mepaDismiss ? undefined : () => closeSnackbar(id)} />;
});
MaterialDesignContent.displayName = 'MaterialDesignContent';
export default memo(MaterialDesignContent);
