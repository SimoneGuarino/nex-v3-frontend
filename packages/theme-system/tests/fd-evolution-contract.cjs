module.exports = {
  "packages/fd-ui/src/components/UI/buttons/FDButton.tsx": {
    "before": "d972b0f4c2480ea36c07c2d2b5de49f8c1c28426c8117db507c8ef95323071e8",
    "after": "ab54b846420cc1bcc2934e7214897dc6bc14f29c9f6e9527b5e4401027a7cba0",
    "edits": [
      {
        "at": 1,
        "old": "import { motion, type HTMLMotionProps, type Variants } from \"framer-motion\";\n",
        "new": "import { motion, useReducedMotion, type HTMLMotionProps, type Variants } from \"framer-motion\";\n"
      },
      {
        "at": 118,
        "old": "    initial: { scale: 0.98, opacity: 0 },\n    animate: {\n        scale: 1,\n        opacity: 1,\n        transition: { type: \"spring\", stiffness: 300, damping: 24 },\n    },\n    hover: {\n        scale: 1.03,\n        transition: { type: \"spring\", stiffness: 420, damping: 22 },\n    },\n    tap: {\n        scale: 0.97,\n        transition: { type: \"spring\", stiffness: 520, damping: 30 },\n    },\n    exit: { scale: 0.96, opacity: 0, transition: { duration: 0.15 } },\n",
        "new": "    initial: { scale: 1, opacity: 1 },\n    animate: { scale: 1, opacity: 1 },\n    hover: { scale: 1 },\n    tap: { scale: 0.98, transition: { duration: 0.15, ease: \"easeOut\" } },\n    exit: { scale: 1, opacity: 1 },\n"
      },
      {
        "at": 168,
        "old": "",
        "new": "        const reducedMotion = useReducedMotion();\n"
      },
      {
        "at": 171,
        "old": "",
        "new": "        // A consumer-provided height is an explicit geometry contract.\n        const customHeight = /(?:^|\\s)(?:[^\\s]*:)?!?(?:h|min-h|max-h|size)-\\S+/.test(className ?? \"\") ||\n            rest.style?.height !== undefined || rest.style?.minHeight !== undefined || rest.style?.maxHeight !== undefined;\n"
      },
      {
        "at": 175,
        "old": "            \"nex-fd-button inline-flex items-center justify-center gap-2\",\n",
        "new": "            \"nex-fd-button nex-fd-evo-action inline-flex items-center justify-center gap-2\",\n"
      },
      {
        "at": 178,
        "old": "            \"transition-colors duration-150\",\n            radiusMap[radius],\n            sizeMap[size],\n            `text-${textSize}`,\n",
        "new": "            props.radius === undefined ? \"nex-fd-evo-control-radius\" : radiusMap[radius],\n            props.size === undefined && !customHeight ? \"nex-fd-evo-action-size\" : sizeMap[size],\n            props.textSize === undefined ? \"nex-fd-evo-body\" : `text-${textSize}`,\n"
      },
      {
        "at": 195,
        "old": "",
        "new": "            \"aria-busy\": loading || undefined,\n"
      },
      {
        "at": 207,
        "old": "                    <span className=\"mr-2 animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full\" />\n",
        "new": "                    <span className=\"mr-2 nex-fd-evo-spinner animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full\" />\n"
      },
      {
        "at": 231,
        "old": "                initial=\"initial\"\n",
        "new": "                initial={false}\n"
      },
      {
        "at": 234,
        "old": "                whileHover={!isDisabled ? \"hover\" : undefined}\n                whileTap={!isDisabled ? \"tap\" : undefined}\n",
        "new": "                whileHover={!isDisabled && !reducedMotion ? \"hover\" : undefined}\n                whileTap={!isDisabled && !reducedMotion ? \"tap\" : undefined}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/buttons/FDIconButton.tsx": {
    "before": "0e1e87900299e3f3495c6499c5a36e0fa3338c4542bce5cedec5dbbf80595090",
    "after": "2338defa84f85ff850a0cd1825005a3328dac5cf5661061ac0e1665403b0e5a1",
    "edits": [
      {
        "at": 1,
        "old": "import { motion, type HTMLMotionProps, type Variants } from \"framer-motion\";\n",
        "new": "import { motion, useReducedMotion, type HTMLMotionProps, type Variants } from \"framer-motion\";\n"
      },
      {
        "at": 117,
        "old": "    animate: {\n        scale: 1,\n        opacity: 1,\n        transition: { type: \"spring\", stiffness: 320, damping: 24 },\n    },\n    hover: {\n        scale: 1.08,\n        transition: { type: \"spring\", stiffness: 420, damping: 22 },\n    },\n    tap: {\n        scale: 0.94,\n        transition: { type: \"spring\", stiffness: 520, damping: 30 },\n    },\n    exit: {\n        scale: 0.96,\n        opacity: 0,\n        transition: { duration: 0.15 },\n    },\n",
        "new": "    animate: { scale: 1, opacity: 1, transition: { duration: 0.15, ease: \"easeOut\" } },\n    hover: { scale: 1 },\n    tap: { scale: 0.98, transition: { duration: 0.15, ease: \"easeOut\" } },\n    exit: { scale: 1, opacity: 1 },\n"
      },
      {
        "at": 138,
        "old": "            initial = true,\n",
        "new": "            initial = false,\n"
      },
      {
        "at": 146,
        "old": "",
        "new": "        const reducedMotion = useReducedMotion();\n"
      },
      {
        "at": 150,
        "old": "            \"fd-icon-button nex-fd-button inline-flex items-center justify-center\",\n            \"transition-colors duration-150\",\n            sizeClasses[size],\n            roundedClasses[rounded],\n",
        "new": "            \"fd-icon-button nex-fd-button nex-fd-evo-action inline-flex items-center justify-center\",\n            props.size === undefined ? \"nex-fd-evo-icon-size text-base\" : sizeClasses[size],\n            props.rounded === undefined ? \"nex-fd-evo-control-radius\" : roundedClasses[rounded],\n"
      },
      {
        "at": 164,
        "old": "",
        "new": "            \"aria-busy\": loading || undefined,\n"
      },
      {
        "at": 174,
        "old": "            <span className=\"w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin\" />\n",
        "new": "            <span className=\"w-5 h-5 border-2 border-current border-t-transparent rounded-full nex-fd-evo-spinner animate-spin\" />\n"
      },
      {
        "at": 210,
        "old": "                initial={initial ? \"initial\" : false}\n",
        "new": "                initial={!reducedMotion && initial ? \"initial\" : false}\n"
      },
      {
        "at": 213,
        "old": "                whileHover={!isDisabled ? \"hover\" : undefined}\n                whileTap={!isDisabled ? \"tap\" : undefined}\n",
        "new": "                whileHover={!isDisabled && !reducedMotion ? \"hover\" : undefined}\n                whileTap={!isDisabled && !reducedMotion ? \"tap\" : undefined}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/input/FDCheckbox.tsx": {
    "before": "3d548c8b6973cc6721a33ca6f9f1e2e9098b5d9677dbc9c6399af5f84173d5c2",
    "after": "8b88f3b041e00028f3c15a92aefe914f165758df3f5fe0acbdae505a0cdf4185",
    "edits": [
      {
        "at": 12,
        "old": "    return <label data-checked={checked} data-disabled={disabled} className={`nex-fd-checkbox flex items-start gap-3 rounded-lg border p-3 text-sm transition-colors ${disabled?'cursor-not-allowed':'cursor-pointer'} ${className}`}>\n",
        "new": "    return <label data-checked={checked} data-disabled={disabled} className={`nex-fd-checkbox flex items-start gap-3 nex-fd-evo-control-radius border p-3 text-sm ${disabled?'cursor-not-allowed':'cursor-pointer'} ${className}`}>\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/input/FDCodeEditor.tsx": {
    "before": "4bc68ea11fba68403b2d2948e1b1c43252154ec068821bb4d795e211b699340e",
    "after": "f13b6f71f15f96ef384b4595f1c6db5a0ba8431d71546d00650c3ad509d3d274",
    "edits": [
      {
        "at": 147,
        "old": "            radius = \"xl\",\n",
        "new": "            radius: requestedRadius,\n"
      },
      {
        "at": 333,
        "old": "            const radiusClass = variant === \"underline\" ? \"rounded-none\" : radiusMap[radius];\n",
        "new": "            const radiusClass = variant === \"underline\" ? \"rounded-none\" : (requestedRadius === undefined ? \"nex-fd-evo-panel-radius\" : radiusMap[requestedRadius]);\n"
      },
      {
        "at": 336,
        "old": "                \"relative overflow-hidden transition-all duration-150 nex-fd-code\",\n",
        "new": "                \"relative overflow-hidden  nex-fd-code\",\n"
      },
      {
        "at": 346,
        "old": "        }, [color, disabled, editorClassName, error, radius, variant]);\n",
        "new": "        }, [color, disabled, editorClassName, error, requestedRadius, variant]);\n"
      },
      {
        "at": 396,
        "old": "                            className=\"absolute bottom-2 right-3 z-10 inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent nex-fd-editor-muted\"\n",
        "new": "                            className=\"absolute bottom-2 right-3 z-10 inline-block h-4 w-4 nex-fd-evo-spinner animate-spin rounded-full border-2 border-current border-t-transparent nex-fd-editor-muted\"\n"
      },
      {
        "at": 439,
        "old": "                            initial=\"initial\"\n",
        "new": "                            initial={false}\n"
      },
      {
        "at": 441,
        "old": "                            whileFocus=\"focus\"\n",
        "new": "                            whileFocus={undefined}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/input/FDDate.tsx": {
    "before": "66b84d475dd8606c865cb70b7576ed681d20cfc01c769bbaa401d5790af82f46",
    "after": "6e53d1b6185c33330e1466f2c91a4d0773969f00dedeb831acbcce8bc02a7b08",
    "edits": [
      {
        "at": 16,
        "old": "import { motion } from \"framer-motion\";\n",
        "new": "import { motion, useReducedMotion } from \"framer-motion\";\n"
      },
      {
        "at": 129,
        "old": "        size = \"md\",\n        radius = \"xl\",\n",
        "new": "        size: requestedSize,\n        radius: requestedRadius,\n"
      },
      {
        "at": 154,
        "old": "",
        "new": "    const reducedMotion = useReducedMotion();\n    const size = requestedSize ?? \"md\";\n"
      },
      {
        "at": 202,
        "old": "        \"peer w-full transition-all duration-150 \",\n        sizeCfg.input, sizeCfg.padX, radiusMap[radius],\n",
        "new": "        \"peer w-full  \",\n        (requestedSize === undefined ? \"nex-fd-evo-field-size nex-fd-evo-body\" : sizeCfg.input), sizeCfg.padX, (requestedRadius === undefined ? \"nex-fd-evo-control-radius\" : radiusMap[requestedRadius]),\n"
      },
      {
        "at": 238,
        "old": "                        whileFocus={{ scale: 1.002 }}\n",
        "new": "                        whileFocus={undefined}\n"
      },
      {
        "at": 245,
        "old": "",
        "new": "                            data-fd-floated={hasValue}\n"
      },
      {
        "at": 247,
        "old": "                            className={`absolute left-3 ${size === \"lg\" ? \"top-2.5\" : \"top-3\"\n                                } origin-left pointer-events-none select-none\n",
        "new": "                            className={`absolute left-3 ${requestedSize === undefined ? \"nex-fd-evo-label\" : size === \"lg\" ? \"top-2.5\" : \"top-3\"} origin-left pointer-events-none select-none\n"
      },
      {
        "at": 250,
        "old": "                            transition={{ duration: 0.16 }}\n",
        "new": "                            transition={{ duration: reducedMotion ? 0 : 0.16 }}\n"
      },
      {
        "at": 318,
        "old": "                        whileFocus={{ scale: 1.002 }}\n",
        "new": "                        whileFocus={undefined}\n"
      },
      {
        "at": 323,
        "old": "",
        "new": "                            data-fd-floated={Boolean(val?.from)}\n"
      },
      {
        "at": 325,
        "old": "                        className={`absolute left-3 ${size === \"lg\" ? \"top-2.5\" : \"top-3\"} origin-left pointer-events-none select-none\n",
        "new": "                        className={`absolute left-3 ${requestedSize === undefined ? \"nex-fd-evo-label\" : size === \"lg\" ? \"top-2.5\" : \"top-3\"} origin-left pointer-events-none select-none\n"
      },
      {
        "at": 328,
        "old": "                        transition={{ duration: 0.16 }}\n",
        "new": "                        transition={{ duration: reducedMotion ? 0 : 0.16 }}\n"
      },
      {
        "at": 369,
        "old": "                        whileFocus={{ scale: 1.002 }}\n",
        "new": "                        whileFocus={undefined}\n"
      },
      {
        "at": 372,
        "old": "",
        "new": "                            data-fd-floated={Boolean(val?.to)}\n"
      },
      {
        "at": 374,
        "old": "                        className={`absolute left-3 ${size === \"lg\" ? \"top-2.5\" : \"top-3\"} origin-left pointer-events-none select-none\n",
        "new": "                        className={`absolute left-3 ${requestedSize === undefined ? \"nex-fd-evo-label\" : size === \"lg\" ? \"top-2.5\" : \"top-3\"} origin-left pointer-events-none select-none\n"
      },
      {
        "at": 377,
        "old": "                        transition={{ duration: 0.16 }}\n",
        "new": "                        transition={{ duration: reducedMotion ? 0 : 0.16 }}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/input/FDInput.tsx": {
    "before": "c53ce87243e1f2b08f5ffa03c27293fc1d59bb6ac421b567cd2b0d51c48d8fb3",
    "after": "27afb515b80fc6f53905166dd5aee754c370aa7677f9cc3ef02084fcf98e361a",
    "edits": [
      {
        "at": 9,
        "old": "import { HTMLMotionProps, motion, Variants } from \"framer-motion\";\n",
        "new": "import { HTMLMotionProps, motion, useReducedMotion, Variants } from \"framer-motion\";\n"
      },
      {
        "at": 75,
        "old": "    <span className=\"animate-spin h-4 w-4 border-2 border-t-transparent border-current rounded-full\" />\n",
        "new": "    <span className=\"nex-fd-evo-spinner animate-spin h-4 w-4 border-2 border-t-transparent border-current rounded-full\" />\n"
      },
      {
        "at": 130,
        "old": "            size = \"md\",\n            radius = \"xl\",\n",
        "new": "            size: requestedSize,\n            radius: requestedRadius,\n"
      },
      {
        "at": 175,
        "old": "",
        "new": "        const reducedMotion = useReducedMotion();\n        const size = requestedSize ?? \"md\";\n"
      },
      {
        "at": 218,
        "old": "                `${radiusMap[radius]} ` +\n                \"peer w-full transition-all duration-150  \" +\n                `${sizeCfg.input} ${sizeCfg.padX} ${leftPad} ${rightPad} ` +\n",
        "new": "                `${(requestedRadius === undefined ? \"nex-fd-evo-control-radius\" : radiusMap[requestedRadius])} ` +\n                \"peer w-full   \" +\n                `${(requestedSize === undefined ? \"nex-fd-evo-field-size nex-fd-evo-body\" : sizeCfg.input)} ${sizeCfg.padX} ${leftPad} ${rightPad} ` +\n"
      },
      {
        "at": 225,
        "old": "        }, [variant, sizeCfg, leftPad, rightPad, vCfg.base, disabled, className, radius]);\n",
        "new": "        }, [variant, sizeCfg, leftPad, rightPad, vCfg.base, disabled, className, requestedRadius, requestedSize]);\n"
      },
      {
        "at": 259,
        "old": "                        initial=\"initial\"\n",
        "new": "                        initial={false}\n"
      },
      {
        "at": 261,
        "old": "                        whileFocus=\"focus\"\n",
        "new": "                        whileFocus={undefined}\n"
      },
      {
        "at": 283,
        "old": "",
        "new": "                            data-fd-floated={focused || hasText}\n"
      },
      {
        "at": 285,
        "old": "                            className={`absolute left-3 ${size === \"lg\" ? \"top-2.5\" : \"top-3\"} \n",
        "new": "                            className={`absolute left-3 ${requestedSize === undefined ? \"nex-fd-evo-label\" : size === \"lg\" ? \"top-2.5\" : \"top-3\"}\n"
      },
      {
        "at": 287,
        "old": "                            variants={labelVariants}\n",
        "new": "                            variants={reducedMotion ? { rest: { y: 0, scale: 1, opacity: 0.9, transition: { duration: 0 } }, float: { y: -21, scale: 0.85, opacity: 0.9, transition: { duration: 0 } } } : labelVariants}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/input/FDSelect.tsx": {
    "before": "bdf53447fb5dbf33f24e63eed79dafdef5c9d6e0272b4883f181a309142e043e",
    "after": "ad1e028cca703a2ce7a76abcd3b84271fb9bd17f000350d18869622c4fb22716",
    "edits": [
      {
        "at": 24,
        "old": "import { motion, Variants } from \"framer-motion\";\n",
        "new": "import { motion, useReducedMotion, Variants } from \"framer-motion\";\n"
      },
      {
        "at": 199,
        "old": "    size = \"md\",\n",
        "new": "    size: requestedSize,\n"
      },
      {
        "at": 201,
        "old": "    radius = \"xl\",\n",
        "new": "    radius: requestedRadius,\n"
      },
      {
        "at": 241,
        "old": "",
        "new": "    const reducedMotion = useReducedMotion();\n    const size = requestedSize ?? \"md\";\n"
      },
      {
        "at": 580,
        "old": "            className=\"z-50 overflow-hidden rounded-md border nex-fd-select-menu\"\n",
        "new": "            className=\"z-50 overflow-hidden nex-fd-evo-control-radius border nex-fd-select-menu\"\n"
      },
      {
        "at": 584,
        "old": "            variants={popVariants}\n",
        "new": "            variants={reducedMotion ? { hidden: { opacity: 1 }, show: { opacity: 1, transition: { duration: 0 } }, exit: { opacity: 1, transition: { duration: 0 } } } : popVariants}\n"
      },
      {
        "at": 724,
        "old": "",
        "new": "                    id={`${id}-trigger`}\n"
      },
      {
        "at": 733,
        "old": "                        \"peer w-full text-left transition-all duration-150\",\n                        sizeCfg.control, sizeCfg.padX, radiusMap[radius],\n",
        "new": "                        \"peer w-full text-left \",\n                        (requestedSize === undefined ? \"nex-fd-evo-field-size nex-fd-evo-body\" : sizeCfg.control), sizeCfg.padX, (requestedRadius === undefined ? \"nex-fd-evo-control-radius\" : radiusMap[requestedRadius]),\n"
      },
      {
        "at": 748,
        "old": "                            {hasValue ? selectedText : placeholder}\n",
        "new": "                            {hasValue ? selectedText : label && animatedLabel && !open ? \"\" : placeholder}\n"
      },
      {
        "at": 770,
        "old": "                            <MdExpandMoreIcon className={`transition ${open ? \"rotate-180\" : \"\"}`} />\n",
        "new": "                            <MdExpandMoreIcon className={`nex-fd-evo-select-caret transition ${open ? \"rotate-180\" : \"\"}`} />\n"
      },
      {
        "at": 778,
        "old": "",
        "new": "                            data-fd-floated={open || hasValue}\n"
      },
      {
        "at": 780,
        "old": "                        className={`absolute left-3 ${size === \"lg\" ? \"top-2.5\" : \"top-3\"} origin-left pointer-events-none select-none\n",
        "new": "                        className={`absolute left-3 ${requestedSize === undefined ? \"nex-fd-evo-label\" : size === \"lg\" ? \"top-2.5\" : \"top-3\"} origin-left pointer-events-none select-none\n"
      },
      {
        "at": 783,
        "old": "                        transition={{ duration: 0.16 }}\n",
        "new": "                        transition={{ duration: reducedMotion ? 0 : 0.16 }}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/input/FDSwitch.tsx": {
    "before": "1034565a8a5980a512f0151c9b96bebef61381cc5f847f449c1c7d4b52da8f0a",
    "after": "e6f8ca7e9974e96e175f632f2a63628b749d69dbe1f1224a99f509b84deef663",
    "edits": [
      {
        "at": 71,
        "old": "                \"nex-fd-switch relative inline-flex items-center rounded-full transition-colors duration-200\",\n",
        "new": "                \"nex-fd-switch relative inline-flex items-center rounded-full\",\n"
      },
      {
        "at": 81,
        "old": "                    \"nex-fd-switch-thumb inline-block transform rounded-full shadow transition-transform duration-200\",\n",
        "new": "                    \"nex-fd-switch-thumb inline-block transform rounded-full shadow\",\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/input/FDTextArea.tsx": {
    "before": "81f18e627800f8cc444eecd90b9bff4549d98bdadacc39fd9473ab478fb1fded",
    "after": "a4e59b971c7508e950132a603a74ed2f85d0e25533601b4ea105bdc2c781dd00",
    "edits": [
      {
        "at": 9,
        "old": "import { HTMLMotionProps, motion, Variants } from \"framer-motion\";\n",
        "new": "import { HTMLMotionProps, motion, useReducedMotion, Variants } from \"framer-motion\";\n"
      },
      {
        "at": 93,
        "old": "            size = \"md\",\n            radius = \"xl\",\n",
        "new": "            size: requestedSize,\n            radius: requestedRadius,\n"
      },
      {
        "at": 128,
        "old": "",
        "new": "        const reducedMotion = useReducedMotion();\n        const size = requestedSize ?? \"md\";\n"
      },
      {
        "at": 135,
        "old": "                `${radiusMap[radius]} ` +\n                \"peer w-full transition-all duration-150 resize-none \" +\n                `${sizeCfg.input} ${sizeCfg.padX} ${sizeCfg.padY} ` +\n",
        "new": "                `${(requestedRadius === undefined ? \"nex-fd-evo-control-radius\" : radiusMap[requestedRadius])} ` +\n                \"peer w-full  resize-none \" +\n                `${requestedSize === undefined ? \"nex-fd-evo-body\" : sizeCfg.input} ${sizeCfg.padX} ${sizeCfg.padY} ` +\n"
      },
      {
        "at": 142,
        "old": "        }, [variant, sizeCfg, vCfg.base, disabled, className, radius]);\n",
        "new": "        }, [variant, sizeCfg, vCfg.base, disabled, className, requestedRadius, requestedSize]);\n"
      },
      {
        "at": 184,
        "old": "                        initial=\"initial\"\n",
        "new": "                        initial={false}\n"
      },
      {
        "at": 186,
        "old": "                        whileFocus=\"focus\"\n",
        "new": "                        whileFocus={undefined}\n"
      },
      {
        "at": 218,
        "old": "                            variants={labelVariants}\n",
        "new": "                            variants={reducedMotion ? { rest: { y: 0, scale: 1, opacity: 0.9, transition: { duration: 0 } }, float: { y: -21, scale: 0.85, opacity: 0.9, transition: { duration: 0 } } } : labelVariants}\n"
      },
      {
        "at": 228,
        "old": "                            <span className=\"animate-spin h-4 w-4 border-2 border-t-transparent border-current rounded-full\" />\n",
        "new": "                            <span className=\"nex-fd-evo-spinner animate-spin h-4 w-4 border-2 border-t-transparent border-current rounded-full\" />\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/input/MarkdownEditor.tsx": {
    "before": "8e6f3a884f261809dadd78314c6d9419737fb372979117c49611fe442945a310",
    "after": "198f2f749de88abdc8a6f8c46969e3325881c67b0f63585a9e1d451868c81707",
    "edits": [
      {
        "at": 355,
        "old": "            className={`flex flex-col rounded-xl h-full border nex-fd-editor-frame overflow-hidden ${className || \"\"}`}\n",
        "new": "            className={`flex flex-col nex-fd-evo-panel-radius h-full border nex-fd-editor-frame overflow-hidden ${className || \"\"}`}\n"
      },
      {
        "at": 359,
        "old": "            <div className=\"sticky top-0 z-20 flex flex-wrap items-center gap-1 p-2 border-b nex-fd-editor-toolbar\">\n",
        "new": "            <div className=\"sticky top-0 z-20 flex flex-wrap items-center nex-fd-evo-toolbar border-b nex-fd-editor-toolbar\">\n"
      },
      {
        "at": 487,
        "old": "            className={`inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm transition-colors nex-fd-editor-tool ${disabled ? \"cursor-not-allowed\" : \"\"}`}\n",
        "new": "            className={`inline-flex h-8 min-w-8 items-center justify-center nex-fd-evo-control-radius px-2 text-sm nex-fd-editor-tool ${disabled ? \"cursor-not-allowed\" : \"\"}`}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/input/RichTextEditor.tsx": {
    "before": "180843ffc80718706cc19f58e947cf18b09ba15aa8936c8b4e13936192d297b4",
    "after": "7e796270b872704abe00dd0dc3b8ba33dee8783d3961dce4d31887e8e669fef0",
    "edits": [
      {
        "at": 491,
        "old": "        rounded-xl border nex-fd-editor-frame ${className || \"\"}`}>\n",
        "new": "        nex-fd-evo-panel-radius border nex-fd-editor-frame ${className || \"\"}`}>\n"
      },
      {
        "at": 493,
        "old": "            <div className=\"flex flex-wrap items-center gap-1 p-2 border-b nex-fd-editor-toolbar\">\n",
        "new": "            <div className=\"flex flex-wrap items-center nex-fd-evo-toolbar border-b nex-fd-editor-toolbar\">\n"
      },
      {
        "at": 683,
        "old": "            className=\"inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm transition-colors nex-fd-editor-tool\"\n",
        "new": "            className=\"inline-flex h-8 min-w-8 items-center justify-center nex-fd-evo-control-radius px-2 text-sm nex-fd-editor-tool\"\n"
      }
    ]
  },
  "packages/theme-system/src/fdEvolutionPresentation.ts": {
    "before": null,
    "after": "4639a67df415fdfea262574b8b3bd3b3bfcf06d356029272624646c37d809f19",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "// Non-chromatic FD geometry. Color authority remains tokens.ts/fdPresentation.ts.\n// Zero-specificity defaults deliberately yield to explicit consumer utilities/style.\nimport { fdEvolutionGeometry } from \"./fdEvolutionTokens\";\nexport { fdEvolutionGeometry };\n\nconst g = fdEvolutionGeometry;\nconst px = (value: number) => `${value}px`;\nconst density = (value: keyof typeof g.density) => ({\n    \"--nex-fd-control-height\": px(g.density[value].control),\n    \"--nex-fd-row-height\": px(g.density[value].row),\n    \"--nex-fd-control-padding-inline\": px(g.density[value].padding),\n});\nconst v = (name: string) => `var(--nex-fd-${name})`;\nconst timing = `${v(\"motion-hover\")} ease`;\nconst transition = [\"background-color\", \"border-color\", \"color\", \"box-shadow\", \"outline-color\"].map(name => `${name} ${timing}`).join(\", \");\nconst controls = \":where(.nex-fd-button, .nex-fd-field, .nex-fd-checkbox, .nex-fd-switch, .nex-fd-code, .nex-fd-editor-tool, .nex-fd-field-adornment)\";\nexport const fdEvolutionStyles = {\n    \":root\": {\n        ...density(\"standard\"),\n        \"--nex-fd-body-size\": px(g.typography.body),\n        \"--nex-fd-metadata-size\": px(g.typography.metadata),\n        \"--nex-fd-section-size\": px(g.typography.section),\n        \"--nex-fd-page-size\": px(g.typography.page),\n        \"--nex-fd-control-radius\": px(g.radius.control),\n        \"--nex-fd-panel-radius\": px(g.radius.panel),\n        \"--nex-fd-space-xs\": px(g.spacing.xs),\n        \"--nex-fd-space-sm\": px(g.spacing.sm),\n        \"--nex-fd-space-md\": px(g.spacing.md),\n        \"--nex-fd-space-lg\": px(g.spacing.lg),\n        \"--nex-fd-space-xl\": px(g.spacing.xl),\n        \"--nex-fd-space-xxl\": px(g.spacing.xxl),\n        \"--nex-fd-motion-hover\": `${g.motion.hover}ms`,\n        \"--nex-fd-motion-press\": `${g.motion.press}ms`,\n        \"--nex-fd-motion-overlay\": `${g.motion.overlay}ms`,\n        \"--nex-fd-motion-signature\": `${g.motion.signature}ms`,\n    },\n    '[data-nex-fd-density=\"compact\"]': density(\"compact\"),\n    '[data-nex-fd-density=\"standard\"]': density(\"standard\"),\n    '[data-nex-fd-density=\"comfortable\"]': density(\"standard\"),\n    '[data-nex-fd-density=\"touch\"]': density(\"touch\"),\n    \":where(.nex-fd-evo-control-radius)\": { borderRadius: v(\"control-radius\") },\n    \":where(.nex-fd-evo-panel-radius)\": { borderRadius: v(\"panel-radius\") },\n    \"button:where(.nex-fd-evo-body), input:where(.nex-fd-evo-body), textarea:where(.nex-fd-evo-body)\": { fontSize: v(\"body-size\"), lineHeight: \"20px\" },\n    \"button:where(.nex-fd-evo-action-size)\": { minHeight: v(\"control-height\"), padding: `6px ${v(\"control-padding-inline\")}`, boxSizing: \"border-box\" },\n    \"button:where(.nex-fd-evo-icon-size)\": { width: v(\"control-height\"), height: v(\"control-height\"), boxSizing: \"border-box\", padding: v(\"space-xs\") },\n    \":where(.nex-fd-evo-field-size)\": { height: v(\"control-height\"), boxSizing: \"border-box\" },\n    // Floating position remains at the border; resting label follows the density.\n    ':where(.nex-fd-evo-label[data-fd-floated=\"false\"])': { top: `calc((${v(\"control-height\")} - 20px) / 2)` },\n    ':where(.nex-fd-evo-label[data-fd-floated=\"true\"])': { top: \"12px\" },\n    \":where(.nex-fd-evo-label)\": { transition: `top ${timing}` },\n    [controls]: { transition },\n    \":where(.nex-fd-field-outline:not(:disabled):not(:focus):not([aria-expanded=true]):not(.nex-fd-field-error)):hover\": {\n        boxShadow: \"inset 0 0 0 1px var(--nex-color-border-strong)\",\n    },\n    \":where(.nex-fd-evo-action.nex-fd-variant-solid.nex-fd-tone-primary):enabled:hover\": {\n        boxShadow: \"0 2px 6px var(--nex-color-accent-soft)\",\n    },\n    \":where(.nex-fd-switch-thumb)\": { transition: `transform ${v(\"motion-hover\")} ease` },\n    \":where(.nex-fd-evo-toolbar)\": { gap: v(\"space-xs\"), padding: v(\"space-sm\") },\n    // Native actions get tactile feedback without transform/geometry changes.\n    \".nex-fd-evo-action:enabled:active\": { boxShadow: \"inset 0 0 0 1px var(--nex-color-border-strong)\" },\n    \".nex-fd-evo-action[aria-busy=true]\": { cursor: \"progress\" },\n    \"@media (prefers-reduced-motion: reduce)\": {\n        [controls + \", :where(.nex-fd-evo-label, .nex-fd-switch-thumb, .nex-fd-evo-select-caret)\"]: { transition: \"none !important\" },\n        \":where(.nex-fd-evo-action, .nex-fd-evo-spinner)\": { animation: \"none !important\" },\n    },\n};\n"
      }
    ]
  },
  "packages/theme-system/src/fdEvolutionTokens.ts": {
    "before": null,
    "after": "72c73b51d2366eb314996a3588688e20013d378c00a57f49a10958c862b4847a",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "/** Canonical non-chromatic FD Evolution geometry and adapter-neutral motion.\n * getSemanticThemeTokens remains the sole color authority. Pure resolvers never write the DOM.\n * comfortable is the retained compatibility name for standard density.\n */\nexport type FDEvolutionDensity = \"compact\" | \"comfortable\" | \"touch\" | \"standard\";\nexport type FDEvolutionMotion = \"full\" | \"reduced\";\n\nexport const fdEvolutionGeometry = {\n    typography: { body: 14, metadata: 12, section: 24, page: 30 },\n    spacing: { xs: 4, sm: 8, md: 12, lg: 16, intermediate: 20, xl: 24, xxl: 32 },\n    radius: { control: 9, panel: 14, overlay: 18, pill: 999 },\n    density: { standard: { control: 38, row: 48, padding: 16 }, compact: { control: 32, row: 36, padding: 8 }, touch: { control: 48, row: 52, padding: 16 } },\n    motion: { instant: 80, hover: 160, press: 150, overlay: 240, spatial: 260, signature: 600 },\n} as const;\n\nconst g = fdEvolutionGeometry;\nconst px = (value: number) => `${value}px`;\nconst geometry = {\n    \"--nex-radius-control\": px(g.radius.control),\n    \"--nex-radius-surface\": px(g.radius.panel),\n    \"--nex-radius-overlay\": px(g.radius.overlay),\n    \"--nex-radius-pill\": px(g.radius.pill),\n    \"--nex-space-1\": px(g.spacing.xs),\n    \"--nex-space-2\": px(g.spacing.sm),\n    \"--nex-space-3\": px(g.spacing.md),\n    \"--nex-space-4\": px(g.spacing.lg),\n    \"--nex-space-5\": px(g.spacing.intermediate),\n    \"--nex-space-6\": px(g.spacing.xl),\n    \"--nex-font-ui\": \"Inter, system-ui, sans-serif\",\n    \"--nex-font-size-caption\": px(g.typography.metadata),\n    \"--nex-font-size-control\": px(g.typography.body),\n    \"--nex-font-size-body\": px(g.typography.body),\n    \"--nex-font-size-heading\": px(g.typography.section),\n    \"--nex-font-weight-normal\": \"400\",\n    \"--nex-font-weight-medium\": \"500\",\n    \"--nex-font-weight-semibold\": \"600\",\n    \"--nex-line-height-body\": \"1.5\",\n    \"--nex-line-height-control\": \"1.4\",\n    \"--nex-focus-width\": \"2px\",\n    \"--nex-focus-offset\": \"2px\",\n    \"--nex-focus-color\": \"var(--nex-color-focus-ring)\",\n    \"--nex-material-solid\": \"var(--nex-color-surface)\",\n    \"--nex-material-satin\": \"linear-gradient(145deg, var(--nex-color-surface-elevated), var(--nex-color-surface-subtle))\",\n    // Opaque fallback is intentional. Glass is only enabled on audited overlays.\n    \"--nex-material-glass-fallback\": \"var(--nex-color-surface-overlay)\",\n    \"--nex-material-glass\": \"color-mix(in srgb, var(--nex-color-surface-overlay) 92%, transparent)\",\n    \"--nex-material-glass-blur\": \"12px\",\n    \"--nex-material-chromatic\": \"var(--nex-gradient-signature)\",\n    \"--nex-elevation-overlay\": \"var(--nex-panel-shadow)\",\n    \"--nex-elevation-drawer\": \"var(--nex-panel-shadow-drawer)\",\n    \"--nex-motion-ease-out\": \"cubic-bezier(.16, 1, .3, 1)\",\n    \"--nex-motion-ease-standard\": \"cubic-bezier(.2, 0, 0, 1)\",\n} as const;\n\nconst densities = { ...g.density, comfortable: g.density.standard } as const;\nconst durations = { instant: g.motion.instant, quick: g.motion.hover, standard: g.motion.overlay, spatial: g.motion.spatial, signature: g.motion.signature } as const;\n\n/** Resolve at the preview/consumer boundary. No localStorage, DOM or animation side effects.\n * Motion preference must be provided by the consumer (e.g. prefers-reduced-motion).\n * These are CSS variables, not overrides for existing component props or MUI defaults.\n */\nexport function getFDEvolutionTokens(density: FDEvolutionDensity = \"comfortable\", motion: FDEvolutionMotion = \"full\") {\n    const d = densities[density];\n    const duration = (key: FDEvolutionMotionRole) => getFDEvolutionMotionSpec(key, motion).cssDuration;\n    return {\n        ...geometry,\n        \"--nex-control-height-sm\": px(g.density.compact.control),\n        \"--nex-control-height-md\": px(g.density.standard.control),\n        \"--nex-control-height-lg\": px(g.density.touch.control),\n        \"--nex-density-control-height\": px(d.control),\n        \"--nex-density-control-padding-inline\": px(d.padding),\n        \"--nex-density-row-min-height\": px(d.row),\n        \"--nex-motion-instant\": duration(\"instant\"),\n        \"--nex-motion-quick\": duration(\"quick\"),\n        \"--nex-motion-standard\": duration(\"standard\"),\n        \"--nex-motion-spatial\": duration(\"spatial\"),\n        \"--nex-motion-signature\": duration(\"signature\"),\n    };\n}\nexport type FDEvolutionTokens = ReturnType<typeof getFDEvolutionTokens>;\n\n/** P05.2: one timing authority for CSS and animation adapters. */\nexport type FDEvolutionMotionRole = keyof typeof durations;\nexport type FDEvolutionMotionPreference = \"system\" | FDEvolutionMotion;\n\n/** An explicit Full preference must never override the OS accessibility setting. */\nexport function resolveFDEvolutionMotion(preference: FDEvolutionMotionPreference, systemReduced: boolean): FDEvolutionMotion {\n    return systemReduced || preference === \"reduced\" ? \"reduced\" : \"full\";\n}\n\n/** Fresh adapter-neutral timing. Reduced mode has no elapsed animation time. */\nexport function getFDEvolutionMotionSpec(role: FDEvolutionMotionRole, motion: FDEvolutionMotion = \"full\") {\n    const cssDuration = motion === \"reduced\" ? \"0ms\" : `${durations[role]}ms`;\n    const durationMs = Number.parseInt(cssDuration, 10);\n    return {\n        cssDuration,\n        durationMs,\n        durationSeconds: durationMs / 1000,\n        cssEase: geometry[\"--nex-motion-ease-out\"],\n        enabled: motion === \"full\",\n    };\n}\n"
      }
    ]
  },
  "packages/theme-system/src/index.ts": {
    "before": "d858ce1f54dfd65b9741988671f7109854c174b510f0407ce0cc3c4b88048207",
    "after": "e99c86677a1424c993bbc83ff68d0910d180128b0cfae731ddb382e9e475bbe2",
    "edits": [
      {
        "at": 5,
        "old": "",
        "new": "export * from \"./fdEvolutionTokens\";\n"
      }
    ]
  },
  "packages/theme-system/src/provider.tsx": {
    "before": "ad10f5eb27a28314492cf18d55a2d98dcd03632024b6a5befc4af7e9faee2e2e",
    "after": "e85c75644f36c9e28893c06f5b2ad41c25a05387d0db0e8d447908e4bf2bd767",
    "edits": [
      {
        "at": 5,
        "old": "",
        "new": "import { fdEvolutionStyles } from \"./fdEvolutionPresentation\";\n"
      },
      {
        "at": 74,
        "old": "",
        "new": "                <GlobalStyles styles={fdEvolutionStyles} />\n"
      }
    ]
  }
};
