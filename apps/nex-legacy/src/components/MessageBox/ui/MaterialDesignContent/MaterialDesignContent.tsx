import React, { memo, forwardRef } from 'react';
import clsx from 'clsx';
import SnackbarContent from '../../SnackbarContent';
import { CustomContentProps } from '../../types';
import { ComponentClasses, makeStyles } from '../../utils/styles';

const classes = makeStyles({
    root: {
        backgroundColor: 'var(--nex-snackbar-background, var(--nex-color-surface-overlay))',
        color: 'var(--nex-snackbar-foreground, var(--nex-color-text-primary))',
        fontSize: 'var(--nex-fd-body-size, 14px)',
        lineHeight: 1.43,
        letterSpacing: '0.01071em',
        alignItems: 'center',
        padding: 'var(--nex-fd-space-sm, 8px) var(--nex-fd-space-lg, 16px)',
        borderRadius: 'var(--nex-fd-panel-radius, 14px)',
        boxShadow: 'var(--nex-panel-shadow)',
    },
    lessPadding: {
        paddingLeft: `${8 * 2.5}px`,
    },
    default: {
        '--nex-snackbar-background': 'var(--nex-color-surface-overlay)',
        '--nex-snackbar-foreground': 'var(--nex-color-text-primary)',
    },
    success: {
        '--nex-snackbar-background': 'var(--nex-color-success)',
        '--nex-snackbar-foreground': 'var(--nex-color-success-contrast)',
    },
    error: {
        '--nex-snackbar-background': 'var(--nex-color-danger)',
        '--nex-snackbar-foreground': 'var(--nex-color-danger-contrast)',
    },
    warning: {
        '--nex-snackbar-background': 'var(--nex-color-warning)',
        '--nex-snackbar-foreground': 'var(--nex-color-warning-contrast)',
    },
    info: {
        '--nex-snackbar-background': 'var(--nex-color-info)',
        '--nex-snackbar-foreground': 'var(--nex-color-info-contrast)',
    },
    message: {
        display: 'flex',
        alignItems: 'center',
        padding: '8px 0',
    },
    action: {
        display: 'flex',
        alignItems: 'center',
        marginLeft: 'auto',
        paddingLeft: '16px',
        marginRight: '-8px',
    },
});

const ariaDescribedby = 'notistack-snackbar';

const MaterialDesignContent = forwardRef<HTMLDivElement, CustomContentProps>((props, forwardedRef) => {
    const {
        id,
        message,
        action: componentOrFunctionAction,
        iconVariant,
        variant,
        hideIconVariant,
        style,
        className,
    } = props;

    const icon = iconVariant[variant];

    let action = componentOrFunctionAction;
    if (typeof action === 'function') {
        action = action(id);
    }

    return (
        <SnackbarContent
            ref={forwardedRef}
            role="alert"
            aria-describedby={ariaDescribedby}
            style={style}
            className={clsx(
                ComponentClasses.MuiContent,
                ComponentClasses.MuiContentVariant(variant),
                classes.root,
                { [classes.lessPadding]: !hideIconVariant && icon },
                classes[variant],
                className
            )}
        >
            <div id={ariaDescribedby} className={classes.message}>
                {!hideIconVariant ? icon : null}
                {message}
            </div>
            {action && <div className={classes.action}>{action}</div>}
        </SnackbarContent>
    );
});

MaterialDesignContent.displayName = 'MaterialDesignContent';

export default memo(MaterialDesignContent);
