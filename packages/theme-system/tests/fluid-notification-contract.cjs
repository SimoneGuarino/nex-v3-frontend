const assert=require('node:assert/strict');
const hash=s=>require('node:crypto').createHash('sha256').update(s).digest('hex');
const contracts = {
  "apps/nex-legacy/src/components/MessageBox/ReportComplete.tsx": {
    "before": "d90545f5e6180a8ae900e744e819b24b50a5fc187f88a86f168cbae94a20f7ae",
    "after": "a109b34335b0ed8b4f01fd4061f618ca431c0833e7deff675062f921e653368e",
    "edits": [
      {
        "at": 0,
        "old": "import { forwardRef, useCallback } from \"react\";\nimport { makeStyles } from \"@mui/styles\";\nimport Typography from \"@mui/material/Typography\";\nimport Card from \"@mui/material/Card\";\nimport IconButton from \"@mui/material/IconButton\";\n\n",
        "new": "import React, { forwardRef, useCallback } from \"react\";\nimport { FDSnackbar } from \"@nex/fd-ui\";\n"
      },
      {
        "at": 4,
        "old": "import SnackbarContent from \"./SnackbarContent\";\nimport { Stack } from \"@mui/material\";\nimport { TypeToIcon } from \"./utils/typeToIcon\";\n\n",
        "new": ""
      },
      {
        "at": 6,
        "old": "import { icon_close } from \"config/icons\";\n\n\n\nconst useStyles: any = makeStyles(() => ({\n    root: {\n        \"@media (min-width:600px)\": {\n            minWidth: \"344px !important\"\n        }\n    },\n    card: {\n        width: \"100%\",\n        display: 'flex',\n        alignItems: 'flex-start',\n        padding: 10,\n        borderRadius: 20,\n    },\n    actionRoot: {\n        padding: \"8px 8px 8px 16px\",\n        justifyContent: \"space-between\"\n    },\n    icons: {\n        marginLeft: \"auto\"\n    },\n    expand: {\n        padding: \"8px 8px\",\n        transform: \"rotate(0deg)\",\n        color: \"var(--nex-color-text-muted)\",\n        transition: \"all .2s\"\n    },\n    expandOpen: {\n        transform: \"rotate(180deg)\"\n    },\n    stack: {\n        width: '100%'\n    },\n    checkIcon: {\n        fontSize: 20,\n        paddingRight: 4\n    },\n    button: {\n        padding: 0,\n        textTransform: \"none\"\n    }\n}));\n\n\n",
        "new": ""
      },
      {
        "at": 13,
        "old": "const ReportComplete = forwardRef<HTMLDivElement, ReportCompleteProps>(\n    ({ id, ...props }, ref) => {\n        const classes = useStyles();\n        const { closeSnackbar } = useSnackbar();\n\n\n        const handleDismiss = useCallback(() => {\n            closeSnackbar(id);\n        }, [id, closeSnackbar]);\n\n\n        return (\n            <SnackbarContent ref={ref} className={classes.root}>\n                <Card className={classes.card} sx={{ backgroundColor: \"var(--nex-color-surface-overlay)\" }}>\n                    {TypeToIcon({ type: props.type })}\n\n                    <Stack gap={1} alignItems='flex-start' width='100%' sx={{ pt: 1, ml: 2 }}>\n                        <Stack className={classes.stack}>\n                            <Typography variant=\"subtitle2\" className={classes.typography} sx={{\n                                color: \"var(--nex-color-text-primary)\"\n                            }}>\n                                {props.title || 'Nex Dashboard'}\n                            </Typography>\n                            <Typography\n                                gutterBottom\n                                variant=\"caption\"\n                                style={{ color: \"var(--nex-color-text-muted)\", display: \"block\" }}\n                            >\n                                {props.message}\n                            </Typography>\n\n                        </Stack>\n\n                        <Stack className={classes.stack}>\n                            <Typography variant=\"body2\" sx={{ fontSize: '0.7rem', color: \"var(--nex-color-text-primary)\" }}>\n                                {formatDistanceToNow(props.date, { locale: it }) + \" fa\"}\n                            </Typography>\n                        </Stack>\n                    </Stack>\n\n                    <IconButton\n                        size=\"small\"\n                        className={classes.expand}\n                        onClick={handleDismiss}\n                    >\n                        {icon_close({ color: \"var(--nex-color-text-muted)\" })}\n                    </IconButton>\n\n                </Card>\n            </SnackbarContent>\n        );\n    }\n);\n\n",
        "new": "const ReportComplete = forwardRef<HTMLDivElement, ReportCompleteProps>(({ id, ...props }, ref) => {\n    const { closeSnackbar } = useSnackbar();\n    const handleDismiss = useCallback(() => closeSnackbar(id), [id, closeSnackbar]);\n    const action = typeof props.action === 'function' ? props.action(id) : props.action;\n    return <FDSnackbar ref={ref} tone={props.type && props.type !== 'info' ? props.type : props.tone === 'ai' ? 'ai' : 'info'} title={props.title || 'Nex Dashboard'}\n        message={props.message} metadata={formatDistanceToNow(props.date, { locale: it }) + \" fa\"}\n        hideIcon={props.hideIconVariant} action={action} progress={props.progress}\n        className={props.className} style={props.style} onDismiss={handleDismiss} />;\n});\n"
      },
      {
        "at": 23,
        "old": "\n",
        "new": ""
      }
    ]
  },
  "apps/nex-legacy/src/components/MessageBox/SnackbarContainer/SnackbarContainer.tsx": {
    "before": "c42287ed93ded0200a5d9f3a8a9296bd86373d2ec5012bab6f1a14a80fb6fee1",
    "after": "37835a9349a794e3bb034a7ca4ce5083323c2fead383df5d4479d8b3a671bccb",
    "edits": [
      {
        "at": 3,
        "old": "",
        "new": "import { fdNotificationGeometry as g, getFunctionalMotionSpec } from '@nex/theme-system';\n"
      },
      {
        "at": 9,
        "old": "    view: { default: 20, dense: 4 },\n    snackbar: { default: 6, dense: 2 },\n",
        "new": "    view: { default: g.viewportMargin, dense: 4 },\n    snackbar: { default: g.gap / 2, dense: 2 },\n"
      },
      {
        "at": 15,
        "old": "const xsWidthMargin = 16;\n",
        "new": "const xsWidthMargin = g.mobileMargin;\n"
      },
      {
        "at": 27,
        "old": "            duration: 300,\n            easing: 'ease',\n",
        "new": "            duration: getFunctionalMotionSpec('spatial').durationMs,\n            easing: getFunctionalMotionSpec('spatial').cssEase,\n"
      },
      {
        "at": 35,
        "old": "            transition: 'padding 300ms ease 0ms',\n",
        "new": "            transition: createTransition('padding', { duration: getFunctionalMotionSpec('spatial').durationMs, easing: getFunctionalMotionSpec('spatial').cssEase }),\n"
      },
      {
        "at": 40,
        "old": "            maxWidth: `calc(100% - ${xsWidthMargin * 2}px)`,\n",
        "new": "            maxWidth: `calc(100% - ${xsWidthMargin * 2}px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px))`,\n"
      },
      {
        "at": 53,
        "old": "        bottom: `${indents.view.default - indents.snackbar.default}px`,\n",
        "new": "        bottom: `calc(${indents.view.default - indents.snackbar.default}px + env(safe-area-inset-bottom, 0px))`,\n"
      },
      {
        "at": 62,
        "old": "            left: `${xsWidthMargin}px`,\n",
        "new": "            left: `calc(${xsWidthMargin}px + env(safe-area-inset-left, 0px))`,\n"
      },
      {
        "at": 71,
        "old": "            right: `${xsWidthMargin}px`,\n",
        "new": "            right: `calc(${xsWidthMargin}px + env(safe-area-inset-right, 0px))`,\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/MessageBox/SnackbarItem/Snackbar.tsx": {
    "before": "67adda2614a0d9f8a098902b34331b073638fb7973d429892833642aa4ea8ace",
    "after": "a4b2c416836a8fe739135e8b3f479793ec50922bd8f2f77b6c7215da152d74c0",
    "edits": [
      {
        "at": 31,
        "old": "",
        "new": "    const hovered = React.useRef(false);\n    const focused = React.useRef(false);\n    const windowBlurred = React.useRef(false);\n"
      },
      {
        "at": 42,
        "old": "        if (!onClose || autoHideDurationParam == null) {\n",
        "new": "        if (!open || !onClose || autoHideDurationParam == null || hovered.current || focused.current || windowBlurred.current) {\n"
      },
      {
        "at": 90,
        "old": "",
        "new": "        hovered.current = true;\n"
      },
      {
        "at": 98,
        "old": "",
        "new": "        hovered.current = false;\n"
      },
      {
        "at": 100,
        "old": "",
        "new": "    };\n\n    const handleFocus: React.FocusEventHandler<HTMLDivElement> = (event) => {\n        SnackbarProps.onFocus?.(event);\n        focused.current = true;\n        handlePause();\n    };\n    const handleBlur: React.FocusEventHandler<HTMLDivElement> = (event) => {\n        SnackbarProps.onBlur?.(event);\n        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {\n            focused.current = false;\n            handleResume();\n        }\n"
      },
      {
        "at": 117,
        "old": "            window.addEventListener('focus', handleResume);\n            window.addEventListener('blur', handlePause);\n",
        "new": "            const onWindowFocus = () => { windowBlurred.current = false; handleResume(); };\n            const onWindowBlur = () => { windowBlurred.current = true; handlePause(); };\n            window.addEventListener('focus', onWindowFocus);\n            window.addEventListener('blur', onWindowBlur);\n"
      },
      {
        "at": 123,
        "old": "                window.removeEventListener('focus', handleResume);\n                window.removeEventListener('blur', handlePause);\n",
        "new": "                window.removeEventListener('focus', onWindowFocus);\n                window.removeEventListener('blur', onWindowBlur);\n                windowBlurred.current = false;\n"
      },
      {
        "at": 139,
        "old": "",
        "new": "            onFocus={handleFocus}\n            onBlur={handleBlur}\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/MessageBox/SnackbarItem/SnackbarItem.tsx": {
    "before": "eeac0d23409254c7da61dca461b856d9cb7b713bed92a85d3d4e8c4d8d4fd722",
    "after": "9dd0f3e37f52032ffbb56b72e5007fe8388cf4a1d8059ac88e9e410d98385cef",
    "edits": [
      {
        "at": 0,
        "old": "import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';\n",
        "new": "import React, { useState, useCallback, useMemo } from 'react';\n"
      },
      {
        "at": 25,
        "old": "        minWidth: '288px',\n",
        "new": "        minWidth: 0,\n"
      },
      {
        "at": 38,
        "old": "    const timeout = useRef<ReturnType<typeof setTimeout>>();\n",
        "new": ""
      },
      {
        "at": 52,
        "old": "        timeout.current = setTimeout(() => {\n            setCollapsed((col) => !col);\n        }, 125);\n",
        "new": "        setCollapsed(false);\n"
      },
      {
        "at": 54,
        "old": "\n    useEffect(\n        () => (): void => {\n            if (timeout.current) {\n                clearTimeout(timeout.current);\n            }\n        },\n        []\n    );\n",
        "new": ""
      }
    ]
  },
  "apps/nex-legacy/src/components/MessageBox/SnackbarProvider/merger.ts": {
    "before": "ca191034a0d51156eb11c2375ccc44836efdadde45a7b5b505182a5011e68b56",
    "after": "9123d9468f619daafa9d06f5342c46719d6295ac3fb61d8e327de5ad90464ea4",
    "edits": [
      {
        "at": 1,
        "old": "",
        "new": "import { getFunctionalMotionSpec } from '@nex/theme-system';\n"
      },
      {
        "at": 6,
        "old": "    maxSnack: 4,\n",
        "new": "    maxSnack: 3,\n"
      },
      {
        "at": 17,
        "old": "        enter: 225,\n        exit: 195,\n",
        "new": "        enter: getFunctionalMotionSpec(\"notificationEnter\").durationMs,\n        exit: getFunctionalMotionSpec(\"notificationExit\").durationMs,\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/MessageBox/transitions/Collapse/Collapse.tsx": {
    "before": "66b779a94854b125390de6b697d1cca907b1ff8bb469d7c44d32611b7558a7bd",
    "after": "37fa1a6aae41ff01e579ee478270bec9b9485e76767fa28c6b4a910dca95d1cf",
    "edits": [
      {
        "at": 4,
        "old": "",
        "new": "import { getFunctionalMotionSpec, useNexReducedMotion } from '@nex/theme-system';\n"
      },
      {
        "at": 24,
        "old": "const timeout = 175;\n",
        "new": ""
      },
      {
        "at": 33,
        "old": "",
        "new": "    const reduced = useNexReducedMotion();\n    const motion = getFunctionalMotionSpec(\"spatial\", reduced);\n    const timeout = motion.durationMs;\n"
      },
      {
        "at": 54,
        "old": "",
        "new": "            style: { transitionTimingFunction: motion.cssEase },\n"
      },
      {
        "at": 78,
        "old": "",
        "new": "            style: { transitionTimingFunction: motion.cssEase },\n"
      },
      {
        "at": 90,
        "old": "",
        "new": "            appear\n"
      },
      {
        "at": 109,
        "old": "                        transition: createTransition('height'),\n",
        "new": "                        transition: createTransition('height', { duration: timeout, easing: motion.cssEase }),\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/MessageBox/transitions/Slide/Slide.tsx": {
    "before": "35402e76dda4ed2fb3923b662fca0aa6c5f8412ffe7946b4cef577b9cb328183",
    "after": "6fed6bead724420bf5388deaa982d6f700c06065dfa46163a68a0a150f43692e",
    "edits": [
      {
        "at": 4,
        "old": "",
        "new": "import { getFunctionalMotionSpec, useNexReducedMotion } from '@nex/theme-system';\n"
      },
      {
        "at": 107,
        "old": "",
        "new": "    const reduced = useNexReducedMotion();\n    const effectiveTimeout = reduced ? 0 : timeout;\n"
      },
      {
        "at": 113,
        "old": "",
        "new": "    const isFluid = (node: HTMLElement) => node.classList.contains('nex-fluid-snackbar');\n    const setFluidOffset = (node: HTMLElement, entering: boolean) => {\n        const x = direction === 'left' ? 22 : direction === 'right' ? -22 : 0;\n        const y = direction === 'down' ? -10 : direction === 'up' || entering ? 10 : 0;\n        node.style.transform = reduced ? 'none' : `translate3d(${x}px, ${y}px, 0) scale(.98)`;\n        node.style.webkitTransform = node.style.transform;\n        node.style.opacity = reduced && entering ? '1' : '0';\n    };\n"
      },
      {
        "at": 122,
        "old": "        setTranslateValue(direction, node);\n",
        "new": "        if (isFluid(node)) setFluidOffset(node, true);\n        else if (!reduced) setTranslateValue(direction, node);\n"
      },
      {
        "at": 132,
        "old": "        const easing = style?.transitionTimingFunction || defaultEasing.easeOut;\n",
        "new": "        const easing = style?.transitionTimingFunction || (isFluid(node) ? getFunctionalMotionSpec(\"notificationEnter\", reduced).cssEase : defaultEasing.easeOut);\n"
      },
      {
        "at": 134,
        "old": "            timeout,\n",
        "new": "            timeout: effectiveTimeout,\n"
      },
      {
        "at": 140,
        "old": "        node.style.transition = createTransition('transform', transitionProps);\n",
        "new": "        node.style.transition = createTransition(isFluid(node) ? ['transform', 'opacity'] : 'transform', transitionProps);\n"
      },
      {
        "at": 144,
        "old": "",
        "new": "        if (isFluid(node)) node.style.opacity = '1';\n"
      },
      {
        "at": 148,
        "old": "        const easing = style?.transitionTimingFunction || defaultEasing.sharp;\n",
        "new": "        const easing = style?.transitionTimingFunction || (isFluid(node) ? getFunctionalMotionSpec(\"notificationExit\", reduced, \"exit\").cssEase : defaultEasing.sharp);\n"
      },
      {
        "at": 150,
        "old": "            timeout,\n",
        "new": "            timeout: effectiveTimeout,\n"
      },
      {
        "at": 156,
        "old": "        node.style.transition = createTransition('transform', transitionProps);\n",
        "new": "        node.style.transition = createTransition(isFluid(node) ? ['transform', 'opacity'] : 'transform', transitionProps);\n"
      },
      {
        "at": 158,
        "old": "        setTranslateValue(direction, node);\n",
        "new": "        if (isFluid(node)) setFluidOffset(node, false);\n        else if (!reduced) setTranslateValue(direction, node);\n"
      },
      {
        "at": 165,
        "old": "",
        "new": "\n    React.useEffect(() => {\n        if (reduced && nodeRef.current) {\n            const node = nodeRef.current as HTMLElement;\n            node.style.transition = 'none';\n            node.style.webkitTransition = 'none';\n            node.style.transform = 'none';\n            node.style.webkitTransform = 'none';\n            if (isFluid(node)) node.style.opacity = inProp ? '1' : '0';\n        }\n    }, [reduced, inProp]);\n"
      },
      {
        "at": 188,
        "old": "        if (nodeRef.current) {\n",
        "new": "        if (nodeRef.current && !(nodeRef.current as HTMLElement).classList.contains('nex-fluid-snackbar') && !reduced) {\n"
      },
      {
        "at": 191,
        "old": "    }, [direction]);\n",
        "new": "    }, [direction, reduced]);\n"
      },
      {
        "at": 195,
        "old": "        if (inProp || direction === 'down' || direction === 'right') {\n",
        "new": "        if (reduced || inProp || direction === 'down' || direction === 'right') {\n"
      },
      {
        "at": 200,
        "old": "            if (nodeRef.current) {\n",
        "new": "            if (nodeRef.current && !(nodeRef.current as HTMLElement).classList.contains('nex-fluid-snackbar')) {\n"
      },
      {
        "at": 211,
        "old": "    }, [direction, inProp]);\n",
        "new": "    }, [direction, inProp, reduced]);\n"
      },
      {
        "at": 231,
        "old": "            timeout={timeout}\n",
        "new": ""
      },
      {
        "at": 232,
        "old": "",
        "new": "            timeout={effectiveTimeout}\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/MessageBox/types.ts": {
    "before": "f63069d6b8d08bd9badd47dcc7a0b887da148e14ea444df4736ccfffb59cdea0",
    "after": "bb789694cb92a22a620b279b02888b48baad8be61e40857d5d6baca6a182e2fb",
    "edits": [
      {
        "at": 197,
        "old": "",
        "new": "    /** Optional presentation for non-error AI feedback; status variants retain priority. */\n    tone?: \"ai\";\n    /** Caller-supplied real progress, 0 to 100. No synthetic advancement. */\n    progress?: number;\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/MessageBox/ui/MaterialDesignContent/MaterialDesignContent.tsx": {
    "before": "84102bad93f8ff4e4f1c3a3f6e4fe368d4667da4a4b9a58c45b65e1244fb9580",
    "after": "8a273f792cc35608c78096bfb3b2027b600d3e8647e9c759da3f8810f1de5389",
    "edits": [
      {
        "at": 2,
        "old": "import SnackbarContent from '../../SnackbarContent';\n",
        "new": "import { FDSnackbar, type FDSnackbarTone } from '@nex/fd-ui';\n"
      },
      {
        "at": 4,
        "old": "import { ComponentClasses, makeStyles } from '../../utils/styles';\n\nconst classes = makeStyles({\n    root: {\n        backgroundColor: 'var(--nex-snackbar-background, var(--nex-color-surface-overlay))',\n        color: 'var(--nex-snackbar-foreground, var(--nex-color-text-primary))',\n        fontSize: 'var(--nex-fd-body-size, 14px)',\n        lineHeight: 1.43,\n        letterSpacing: '0.01071em',\n        alignItems: 'center',\n        padding: 'var(--nex-fd-space-sm, 8px) var(--nex-fd-space-lg, 16px)',\n        borderRadius: 'var(--nex-fd-panel-radius, 14px)',\n        boxShadow: 'var(--nex-panel-shadow)',\n    },\n    lessPadding: {\n        paddingLeft: `${8 * 2.5}px`,\n    },\n    default: {\n        '--nex-snackbar-background': 'var(--nex-color-surface-overlay)',\n        '--nex-snackbar-foreground': 'var(--nex-color-text-primary)',\n    },\n    success: {\n        '--nex-snackbar-background': 'var(--nex-color-success)',\n        '--nex-snackbar-foreground': 'var(--nex-color-success-contrast)',\n    },\n    error: {\n        '--nex-snackbar-background': 'var(--nex-color-danger)',\n        '--nex-snackbar-foreground': 'var(--nex-color-danger-contrast)',\n    },\n    warning: {\n        '--nex-snackbar-background': 'var(--nex-color-warning)',\n        '--nex-snackbar-foreground': 'var(--nex-color-warning-contrast)',\n    },\n    info: {\n        '--nex-snackbar-background': 'var(--nex-color-info)',\n        '--nex-snackbar-foreground': 'var(--nex-color-info-contrast)',\n    },\n    message: {\n        display: 'flex',\n        alignItems: 'center',\n        padding: '8px 0',\n    },\n    action: {\n        display: 'flex',\n        alignItems: 'center',\n        marginLeft: 'auto',\n        paddingLeft: '16px',\n        marginRight: '-8px',\n    },\n});\n\nconst ariaDescribedby = 'notistack-snackbar';\n",
        "new": "import { ComponentClasses } from '../../utils/styles';\nimport defaultIconVariants from '../../utils/defaultIconVariants';\nimport useSnackbar from '../../useSnackbar';\n"
      },
      {
        "at": 9,
        "old": "    const {\n        id,\n        message,\n        action: componentOrFunctionAction,\n        iconVariant,\n        variant,\n        hideIconVariant,\n        style,\n        className,\n    } = props;\n\n",
        "new": "    const { id, message, title, type, tone, progress, action: componentOrFunctionAction, iconVariant, variant, hideIconVariant, style, className } = props;\n    const { closeSnackbar } = useSnackbar();\n    const semanticTone: FDSnackbarTone = variant === 'success' || variant === 'error' || variant === 'warning' ? variant\n        : tone === 'ai' && (!type || type === 'info') ? 'ai'\n        : variant === 'info' ? 'info' : type ?? 'default';\n"
      },
      {
        "at": 15,
        "old": "\n",
        "new": "    // Keep explicit caller-provided nodes; built-in icons now come from FD UI.\n    const customIcon = icon !== defaultIconVariants[variant] ? icon ?? null : undefined;\n"
      },
      {
        "at": 21,
        "old": "\n    return (\n        <SnackbarContent\n            ref={forwardedRef}\n            role=\"alert\"\n            aria-describedby={ariaDescribedby}\n            style={style}\n            className={clsx(\n                ComponentClasses.MuiContent,\n                ComponentClasses.MuiContentVariant(variant),\n                classes.root,\n                { [classes.lessPadding]: !hideIconVariant && icon },\n                classes[variant],\n                className\n            )}\n        >\n            <div id={ariaDescribedby} className={classes.message}>\n                {!hideIconVariant ? icon : null}\n                {message}\n            </div>\n            {action && <div className={classes.action}>{action}</div>}\n        </SnackbarContent>\n    );\n",
        "new": "    // The audited MEPA helper already supplies a keyed close action.\n    const mepaDismiss = Boolean(action && className?.split(/\\s+/).includes('nex-op-mepa-snackbar'));\n    return <FDSnackbar ref={forwardedRef} tone={semanticTone} title={title} message={message} progress={progress}\n        icon={customIcon} hideIcon={hideIconVariant} style={style}\n        className={clsx(ComponentClasses.MuiContent, ComponentClasses.MuiContentVariant(variant), className)}\n        action={mepaDismiss ? undefined : action} trailingAction={mepaDismiss ? action : undefined}\n        onDismiss={mepaDismiss ? undefined : () => closeSnackbar(id)} />;\n"
      },
      {
        "at": 29,
        "old": "\n",
        "new": ""
      },
      {
        "at": 30,
        "old": "\n",
        "new": ""
      }
    ]
  },
  "packages/fd-ui/src/components/UI/feedback/FDSnackbar.tsx": {
    "before": null,
    "after": "467c349ed574ead05b5af96f3d1324d3ca9cd64a8ca5a5b3d419135fa81e7f7c",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import React, { forwardRef } from \"react\";\nimport clsx from \"clsx\";\n\nexport type FDSnackbarTone = \"default\" | \"success\" | \"error\" | \"warning\" | \"info\" | \"ai\";\nexport interface FDSnackbarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, \"title\"> {\n    tone?: FDSnackbarTone;\n    title?: React.ReactNode;\n    message?: React.ReactNode;\n    icon?: React.ReactNode;\n    hideIcon?: boolean;\n    action?: React.ReactNode;\n    trailingAction?: React.ReactNode;\n    metadata?: React.ReactNode;\n    progress?: number;\n    onDismiss?: () => void;\n}\n\nfunction SemanticIcon({ tone }: { tone: FDSnackbarTone }) {\n    return <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" strokeWidth=\"1.7\" strokeLinecap=\"round\" strokeLinejoin=\"round\" aria-hidden=\"true\" focusable=\"false\">\n        {tone === \"ai\" ? <path d=\"M12 2c1.2 6 3.8 8.6 10 10-6.2 1.4-8.8 4-10 10-1.2-6-3.8-8.6-10-10 6.2-1.4 8.8-4 10-10Z\" /> : tone === \"warning\" ? <><path d=\"M12 3 22 20H2L12 3Z\"/><path d=\"M12 9v4m0 3h.01\"/></> : <><circle cx=\"12\" cy=\"12\" r=\"9\"/>{tone === \"success\" ? <path d=\"m8 12 3 3 5-6\"/> : tone === \"error\" ? <path d=\"M12 7v6m0 3h.01\"/> : <path d=\"M12 11v5m0-8h.01\"/>}</>}\n    </svg>;\n}\n\n/** Stateless renderer: the existing provider owns lifecycle, keys and timers. */\nconst FDSnackbar = forwardRef<HTMLDivElement, FDSnackbarProps>(({\n    tone = \"default\", title, message, icon, hideIcon, action, trailingAction, metadata, progress, onDismiss,\n    className, role, ...rootProps\n}, ref) => {\n    const hasProgress = typeof progress === \"number\" && Number.isFinite(progress) && progress >= 0 && progress <= 100;\n    const hasTitle = title !== undefined && title !== null && title !== \"\";\n    return <div {...rootProps} ref={ref} className={clsx(\"nex-fluid-snackbar\", className)} data-tone={tone}\n        role={role ?? (tone === \"error\" || tone === \"warning\" ? \"alert\" : \"status\")}>\n        {!hideIcon && icon !== null && icon !== false && <span className=\"nex-fluid-snackbar-icon\" aria-hidden=\"true\">{icon ?? <SemanticIcon tone={tone} />}</span>}\n        <div className=\"nex-fluid-snackbar-body\">\n            {hasTitle && <div className=\"nex-fluid-snackbar-title\">{title}</div>}\n            {message != null && <div className=\"nex-fluid-snackbar-message\">{message}</div>}\n            {metadata != null && <div className=\"nex-fluid-snackbar-meta\">{metadata}</div>}\n            {action != null && <div className=\"nex-fluid-snackbar-action\">{action}</div>}\n        </div>\n        {(onDismiss || trailingAction != null) && <div className=\"nex-fluid-snackbar-trailing\">\n            {trailingAction}\n            {onDismiss && <button type=\"button\" className=\"nex-fluid-snackbar-close\" onClick={onDismiss} aria-label=\"Chiudi notifica\" title=\"Chiudi notifica\">\n                <svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" strokeWidth=\"1.7\" strokeLinecap=\"round\" aria-hidden=\"true\"><path d=\"m6 6 12 12M18 6 6 18\"/></svg>\n            </button>}\n        </div>}\n        {hasProgress && <div className=\"nex-fluid-snackbar-progress\"><progress max={100} value={progress} aria-label=\"Avanzamento\"/><span>{Math.round(progress!)}%</span></div>}\n    </div>;\n});\nFDSnackbar.displayName = \"FDSnackbar\";\nexport default FDSnackbar;\n"
      }
    ]
  },
  "packages/fd-ui/src/index.ts": {
    "before": "dce348566ecc6cbfc270962a731a1aab0bd4af6b5fbbae52337f6cbfc436cffb",
    "after": "fd7ef09763b5e371c4c2e874578f96add3c2da89e6413afd12b2e84a548f1ccb",
    "edits": [
      {
        "at": 42,
        "old": "",
        "new": "\nexport { default as FDSnackbar, type FDSnackbarProps, type FDSnackbarTone } from \"./components/UI/feedback/FDSnackbar\";\n"
      }
    ]
  },
  "packages/theme-system/src/fdEvolutionTokens.ts": {
    "before": "20eff00bb8cf09629637650274a69ecfdd3750d2c29a37a5964107dfa59ecec2",
    "after": "33fabf8be8ec2f07cdcae92effd6a32a02b2f94e4ccd5b3c28801c15b4d0a392",
    "edits": [
      {
        "at": 110,
        "old": "",
        "new": "    notificationEnter: 380, notificationExit: 220,\n"
      },
      {
        "at": 129,
        "old": "",
        "new": "\n/** P08.0B: shared notification presentation and stack geometry. */\nexport const fdNotificationGeometry = {\n    width: 360, radius: 12, iconSize: 20, iconBox: 36,\n    titleSize: 13, messageSize: 12, gap: 10, viewportMargin: 24, mobileMargin: 12,\n} as const;\n"
      }
    ]
  },
  "packages/theme-system/src/fluidNotificationPresentation.ts": {
    "before": null,
    "after": "f6d030bdc827cbe508d964e1b42bc177ce6d83dd1d4a4fae345921f1034e4e89",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { fdNotificationGeometry as g, getFunctionalMotionSpec } from \"./fdEvolutionTokens\";\n\n// P08.0B: presentation only; queue, persistence and actions belong to the caller.\nconst c = (name: string) => `var(--nex-color-${name})`;\nconst px = (value: number) => `${value}px`;\nconst root = \".nex-fluid-snackbar\";\nconst tone = (ink: string, soft: string) => ({ \"--nex-snack-ink\": c(ink), \"--nex-snack-soft\": c(soft) });\nexport const fluidNotificationStyles = {\n    // Higher specificity only for the historical MEPA colored-surface opt-in.\n    [root + \", \" + root + \".nex-op-mepa-snackbar.notistack-MuiContent\"]: {\n        position: \"relative\", isolation: \"isolate\", boxSizing: \"border-box\", display: \"grid\",\n        gridTemplateColumns: \"auto minmax(0, 1fr) auto\", alignItems: \"start\", gap: px(g.gap),\n        width: px(g.width), maxWidth: \"100%\", minWidth: 0, padding: \"12px 12px 12px 15px\",\n        border: `1px solid ${c(\"border\")}`, borderRadius: px(g.radius),\n        backgroundColor: c(\"surface-overlay\"), backgroundImage: `linear-gradient(145deg, ${c(\"surface-elevated\")}, ${c(\"surface-overlay\")})`,\n        color: c(\"text-primary\"), boxShadow: \"0 6px 20px color-mix(in srgb, var(--nex-overlay-backdrop) 55%, transparent)\",\n        fontFamily: \"Inter, system-ui, sans-serif\", lineHeight: 1.45, fontSize: px(g.messageSize),\n    },\n    [root]: tone(\"text-secondary\", \"surface-subtle\"),\n    ...Object.fromEntries(Object.entries({ success: tone(\"success\", \"success-soft\"), error: tone(\"danger\", \"danger-soft\"), warning: tone(\"warning\", \"warning-soft\"), info: tone(\"info\", \"info-soft\"), ai: tone(\"evolution-ink\", \"surface-subtle\") }).map(([name, vars]) => [root + `[data-tone=\"${name}\"]`, vars])),\n    [root + \":before\"]: {\n        content: '\"\"', position: \"absolute\", insetInlineStart: 0, top: \"11px\", bottom: \"11px\", width: \"3px\", borderRadius: \"3px\", backgroundColor: \"var(--nex-snack-ink)\", pointerEvents: \"none\",\n    },\n    [root + \":after\"]: {\n        content: '\"\"', position: \"absolute\", insetInline: \"12px\", bottom: 0, height: \"2px\", borderRadius: \"2px\", backgroundImage: \"var(--nex-gradient-signature)\",\n        transformOrigin: \"left center\", opacity: 0, pointerEvents: \"none\", animation: `nex-snack-passage ${getFunctionalMotionSpec(\"signature\").cssDuration} ${getFunctionalMotionSpec(\"signature\").cssEase} 1`,\n    },\n    \"@keyframes nex-snack-passage\": { \"0%\": { transform: \"scaleX(0)\", opacity: 0 }, \"30%\": { opacity: 0.9 }, \"100%\": { transform: \"scaleX(1)\", opacity: 0 } },\n    [root + \" .nex-fluid-snackbar-icon\"]: { gridColumn: 1, display: \"grid\", placeItems: \"center\", width: px(g.iconBox), height: px(g.iconBox), borderRadius: \"10px\", backgroundColor: \"var(--nex-snack-soft)\", color: \"var(--nex-snack-ink)\" },\n    [root + \" .nex-fluid-snackbar-icon > svg\"]: { width: px(g.iconSize), height: px(g.iconSize), margin: 0 },\n    [root + \" .nex-fluid-snackbar-body\"]: { gridColumn: 2, minWidth: 0, alignSelf: \"center\", overflowWrap: \"anywhere\" },\n    [root + \" .nex-fluid-snackbar-body:first-child\"]: { gridColumn: \"1 / 3\" },\n    [root + \" .nex-fluid-snackbar-body:last-child\"]: { gridColumnEnd: -1 },\n    [root + \" .nex-fluid-snackbar-title\"]: { fontSize: px(g.titleSize), fontWeight: 600, color: c(\"text-primary\"), marginBottom: \"3px\" },\n    [root + \" .nex-fluid-snackbar-message\"]: { color: c(\"text-primary\"), whiteSpace: \"pre-wrap\" },\n    [root + \" .nex-fluid-snackbar-title + .nex-fluid-snackbar-message, \" + root + \" .nex-fluid-snackbar-meta\"]: { color: c(\"text-secondary\") },\n    [root + \" .nex-fluid-snackbar-meta\"]: { marginTop: \"4px\", fontSize: \"11px\" },\n    [root + \" .nex-fluid-snackbar-action\"]: { display: \"flex\", flexWrap: \"wrap\", gap: \"6px\", alignItems: \"center\", marginTop: \"8px\", color: \"var(--nex-snack-ink)\" },\n    [root + \" .nex-fluid-snackbar-trailing\"]: { gridColumn: 3, display: \"flex\", alignItems: \"center\", gap: \"4px\" },\n    [root + \" .nex-fluid-snackbar-close, \" + root + \" .nex-op-mepa-snackbar-dismiss\"]: { border: 0, background: \"transparent\", color: c(\"text-muted\"), width: \"28px\", height: \"28px\", borderRadius: \"7px\", display: \"grid\", placeItems: \"center\", cursor: \"pointer\", padding: 0, transition: `background-color ${getFunctionalMotionSpec(\"quick\").cssDuration} ${getFunctionalMotionSpec(\"quick\").cssEase}` },\n    [root + \" .nex-fluid-snackbar-close:hover, \" + root + \" .nex-op-mepa-snackbar-dismiss:hover\"]: { backgroundColor: c(\"hover\"), color: c(\"text-primary\") },\n    [root + \" .nex-fluid-snackbar-close:focus-visible, \" + root + \" .nex-op-mepa-snackbar-dismiss:focus-visible\"]: { outline: `2px solid ${c(\"focus-ring\")}`, outlineOffset: \"1px\" },\n    [root + \" .nex-fluid-snackbar-progress\"]: { gridColumn: \"1 / -1\", display: \"flex\", alignItems: \"center\", gap: \"8px\", color: \"var(--nex-snack-ink)\", fontVariantNumeric: \"tabular-nums\" },\n    [root + \" progress\"]: { flex: 1, minWidth: 0, height: \"4px\", border: 0, borderRadius: \"4px\", overflow: \"hidden\", appearance: \"none\", background: c(\"surface-subtle\"), accentColor: \"var(--nex-snack-ink)\" },\n    [root + \" progress::-webkit-progress-bar\"]: { background: c(\"surface-subtle\") },\n    [root + \" progress::-webkit-progress-value\"]: { background: \"var(--nex-snack-ink)\", borderRadius: \"4px\" },\n    [root + \" progress::-moz-progress-bar\"]: { background: \"var(--nex-snack-ink)\", borderRadius: \"4px\" },\n    \"@media (max-width:599.95px)\": { [root]: { width: \"100%\" } },\n    \"@media (prefers-reduced-motion: reduce)\": { [root + \":after\"]: { animation: \"none !important\" }, [root + \", \" + root + \" .nex-fluid-snackbar-close, \" + root + \" .nex-op-mepa-snackbar-dismiss, .notistack-CollapseWrapper, .notistack-SnackbarContainer, .notistack-SnackbarContainer > div\"]: { transition: \"none !important\" } },\n};\n"
      }
    ]
  },
  "packages/theme-system/src/provider.tsx": {
    "before": "e85c75644f36c9e28893c06f5b2ad41c25a05387d0db0e8d447908e4bf2bd767",
    "after": "d27471c6ca832f8d9c0afda9dc27acce205001752f359890b14e524444932a42",
    "edits": [
      {
        "at": 6,
        "old": "",
        "new": "import { fluidNotificationStyles } from \"./fluidNotificationPresentation\";\n"
      },
      {
        "at": 80,
        "old": "",
        "new": "                <GlobalStyles styles={fluidNotificationStyles} />\n"
      }
    ]
  }
};
function undoFluid(f,source,strict=true){
 const s=require('./app-launcher-contract.cjs').undoAppLauncher(f,source,false),c=contracts[f];if(!c)return s;
 if(!strict&&c.before!==null&&hash(s)===c.before)return s;
 assert.equal(hash(s),c.after,f+' P08.0B postimage drift');
 const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
 for(const e of [...c.edits].reverse()){
  const n=e.new.match(/[^\n]*\n|[^\n]+$/g)||[],o=e.old.match(/[^\n]*\n|[^\n]+$/g)||[];
  assert.equal(lines.slice(e.at,e.at+n.length).join(''),e.new,f+' P08.0B hunk drift');lines.splice(e.at,n.length,...o);
 }
 const previous=lines.join('');assert.equal(c.before===null?previous:hash(previous),c.before===null?'':c.before,f+' P08.0B preimage drift');return previous;
}
module.exports={contracts,undoFluid};
