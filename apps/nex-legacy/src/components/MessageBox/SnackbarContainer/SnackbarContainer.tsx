import React, { memo } from 'react';
import clsx from 'clsx';
import createTransition from '../transitions/createTransition';
import { fdNotificationGeometry as g, getFunctionalMotionSpec } from '@nex/theme-system';
import { makeStyles, ComponentClasses } from '../utils/styles';
import { breakpoints, originKeyExtractor } from '../utils';
import { ContainerClassKey, SnackbarProviderProps } from '../types';

const indents = {
    view: { default: g.viewportMargin, dense: 4 },
    snackbar: { default: g.gap / 2, dense: 2 },
};

const collapseWrapper = `.${ComponentClasses.CollapseWrapper}`;

const xsWidthMargin = g.mobileMargin;

const styles = makeStyles({
    root: {
        boxSizing: 'border-box',
        display: 'flex',
        maxHeight: '100%',
        position: 'fixed',
        zIndex: 1400,
        height: 'auto',
        width: 'auto',
        transition: createTransition(['top', 'right', 'bottom', 'left', 'max-width'], {
            duration: getFunctionalMotionSpec('spatial').durationMs,
            easing: getFunctionalMotionSpec('spatial').cssEase,
        }),
        // container itself is invisible and should not block clicks, clicks should be passed to its children
        // a pointerEvents: all is applied in the collapse component
        pointerEvents: 'none',
        [collapseWrapper]: {
            padding: `${indents.snackbar.default}px 0px`,
            transition: createTransition('padding', { duration: getFunctionalMotionSpec('spatial').durationMs, easing: getFunctionalMotionSpec('spatial').cssEase }),
        },
        maxWidth: `calc(100% - ${indents.view.default * 2}px)`,
        [breakpoints.downXs]: {
            width: '100%',
            maxWidth: `calc(100% - ${xsWidthMargin * 2}px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px))`,
        },
    },
    rootDense: {
        [collapseWrapper]: {
            padding: `${indents.snackbar.dense}px 0px`,
        },
    },
    top: {
        top: `${indents.view.default - indents.snackbar.default}px`,
        flexDirection: 'column',
    },
    bottom: {
        bottom: `calc(${indents.view.default - indents.snackbar.default}px + env(safe-area-inset-bottom, 0px))`,
        flexDirection: 'column-reverse',
    },
    left: {
        left: `${indents.view.default}px`,
        [breakpoints.upSm]: {
            alignItems: 'flex-start',
        },
        [breakpoints.downXs]: {
            left: `calc(${xsWidthMargin}px + env(safe-area-inset-left, 0px))`,
        },
    },
    right: {
        right: `${indents.view.default}px`,
        [breakpoints.upSm]: {
            alignItems: 'flex-end',
        },
        [breakpoints.downXs]: {
            right: `calc(${xsWidthMargin}px + env(safe-area-inset-right, 0px))`,
        },
    },
    center: {
        left: '50%',
        transform: 'translateX(-50%)',
        [breakpoints.upSm]: {
            alignItems: 'center',
        },
    },
});

interface SnackbarContainerProps {
    children: React.ReactNode;
    dense: SnackbarProviderProps['dense'];
    anchorOrigin: NonNullable<SnackbarProviderProps['anchorOrigin']>;
    classes: SnackbarProviderProps['classes'];
}

const SnackbarContainer: React.FC<SnackbarContainerProps> = (props) => {
    const { classes = {}, anchorOrigin, dense, children } = props;

    const combinedClassname = clsx(
        ComponentClasses.SnackbarContainer,
        styles[anchorOrigin.vertical],
        styles[anchorOrigin.horizontal],
        { [styles.rootDense]: dense },
        styles.root, // root should come after others to override maxWidth
        classes.containerRoot,
        classes[`containerAnchorOrigin${originKeyExtractor(anchorOrigin)}` as ContainerClassKey]
    );

    return <div className={combinedClassname}>{children}</div>;
};

export default memo(SnackbarContainer);
