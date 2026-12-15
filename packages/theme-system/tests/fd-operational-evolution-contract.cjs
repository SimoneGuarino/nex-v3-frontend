const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const hash = s => crypto.createHash('sha256').update(s).digest('hex');
const contracts = {
  "apps/nex-legacy/src/components/MessageBox/ui/MaterialDesignContent/MaterialDesignContent.tsx": {
    "before": "aec912f44d68c47fcad37c68c20784eceadb3c605a13734c724a30f072f051a5",
    "after": "84102bad93f8ff4e4f1c3a3f6e4fe368d4667da4a4b9a58c45b65e1244fb9580",
    "edits": [
      {
        "at": 10,
        "old": "        fontSize: '0.875rem',\n",
        "new": "        fontSize: 'var(--nex-fd-body-size, 14px)',\n"
      },
      {
        "at": 14,
        "old": "        padding: '6px 16px',\n        borderRadius: '4px',\n        boxShadow:\n            '0px 3px 5px -1px var(--nex-overlay-backdrop),0px 6px 10px 0 color-mix(in srgb, var(--nex-overlay-backdrop) 70%, transparent),0px 1px 18px 0 color-mix(in srgb, var(--nex-overlay-backdrop) 60%, transparent)',\n",
        "new": "        padding: 'var(--nex-fd-space-sm, 8px) var(--nex-fd-space-lg, 16px)',\n        borderRadius: 'var(--nex-fd-panel-radius, 14px)',\n        boxShadow: 'var(--nex-panel-shadow)',\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/Virtualized/table/footerTable/index.tsx": {
    "before": "2b4442ccf389db24f71aa50c35fff96ab424dd562d123948535ab8473250b6bd",
    "after": "123d8802b5764cc54e231b06a699d07dc47317ccb9442392ef2eff858c8ae6ba",
    "edits": [
      {
        "at": 135,
        "old": "",
        "new": "            className=\"nex-fd-evo-table-footer\"\n"
      }
    ]
  },
  "apps/nex-legacy/src/components/Virtualized/table/index.tsx": {
    "before": "f84cd492ebd3dce316ab5c8d63676dfa2277f9b24f09165e93dced3f9d1288ce",
    "after": "573e543676f8d0df2e6804e1f177460b8d041a24b8f22cf4bebbddf65f8995bb",
    "edits": [
      {
        "at": 553,
        "old": "                <div className={`rounded-tl-lg ${headerSettings?.className?.main_container}`} style={{\n",
        "new": "                <div className={`rounded-tl-lg nex-fd-evo-table-header ${headerSettings?.className?.main_container}`} style={{\n"
      },
      {
        "at": 579,
        "old": "    return (<Card sx={{ height: '100%' }} className={className}>\n",
        "new": "    return (<Card sx={{ height: '100%' }} className={clsx('nex-fd-evo-table', className)}>\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/box/FDBackdrop.tsx": {
    "before": "5146618d535c8564d72be016a399e427bcf2096f08f91cf399b6f6ceba9f6ef1",
    "after": "5d3659ca935dff84763c8b47869f82f4d919f186511f5facde4ffcdc7dc2525c",
    "edits": [
      {
        "at": 0,
        "old": "import { motion } from \"framer-motion\";\n",
        "new": "import { motion, useReducedMotion } from \"framer-motion\";\n"
      },
      {
        "at": 2,
        "old": "export const FDBackdrop: React.FC<{ onClick: () => void; passThrough?: boolean }> = ({ onClick, passThrough }) => (\n    <motion.div\n",
        "new": "export const FDBackdrop: React.FC<{ onClick: () => void; passThrough?: boolean }> = ({ onClick, passThrough }) => {\n    const reducedMotion = useReducedMotion();\n    return <motion.div\n"
      },
      {
        "at": 7,
        "old": "        initial={{ opacity: 0 }}\n",
        "new": "        initial={reducedMotion ? false : { opacity: 0 }}\n"
      },
      {
        "at": 10,
        "old": "",
        "new": "        transition={{ duration: reducedMotion ? 0 : 0.24, ease: \"easeOut\" }}\n"
      },
      {
        "at": 12,
        "old": "    />\n);\n",
        "new": "    />;\n};\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/box/FDBox.tsx": {
    "before": "cca3e94d7b9075e547418b83624706c03c59becdf33f3bf9d9cc00d612da7b3b",
    "after": "69fde4c32e3b5a1c2d1ad3c6580f9ddac40d1b866b8d348b3949c1b2199231f0",
    "edits": [
      {
        "at": 30,
        "old": "    xl: \"rounded-xl\", \"2xl\": \"rounded-2xl\", full: \"rounded-full\",\n",
        "new": "    xl: \"nex-fd-evo-panel-radius\", \"2xl\": \"nex-fd-evo-overlay-radius\", full: \"rounded-full\",\n"
      },
      {
        "at": 79,
        "old": "        \"transition-all duration-200\",\n",
        "new": "        \"nex-fd-evo-surface\",\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/box/FDDialog.tsx": {
    "before": "7a9f55c4e6a0f01ac0b567731b19b6ca8781795baae66b6971d3d75f30c77a9e",
    "after": "87019d99e8a4e33c7f27c88ae7f6dd9f46de94bc6b9f1bffce07de894dcbfb7e",
    "edits": [
      {
        "at": 7,
        "old": "import { AnimatePresence, motion, type Variants } from \"framer-motion\";\n",
        "new": "import { AnimatePresence, motion, useReducedMotion, type Variants } from \"framer-motion\";\n"
      },
      {
        "at": 75,
        "old": "    visible: { opacity: 1 },\n",
        "new": "    visible: { opacity: 1, transition: { duration: 0.24 } },\n    exit: { opacity: 0, transition: { duration: 0.2 } },\n"
      },
      {
        "at": 80,
        "old": "    hidden: { opacity: 0, scale: 0.95, y: -10 },\n    visible: { opacity: 1, scale: 1, y: 0, transition: { type: \"spring\" as const, damping: 25, stiffness: 400 } },\n    exit: { opacity: 0, scale: 0.95, y: -10, transition: { duration: 0.15 } },\n",
        "new": "    hidden: { opacity: 0, scale: 0.985, y: 8, transition: { duration: 0.2, ease: \"easeInOut\" } },\n    visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.24, ease: \"easeOut\" } },\n    exit: { opacity: 0, scale: 0.985, y: 8, transition: { duration: 0.2, ease: \"easeInOut\" } },\n"
      },
      {
        "at": 108,
        "old": "",
        "new": "    const reducedMotion = useReducedMotion();\n    const instant: Variants = {\n        hidden: { opacity: 0, transition: { duration: 0 } },\n        visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0 } },\n        exit: { opacity: 0, transition: { duration: 0 } },\n    };\n"
      },
      {
        "at": 174,
        "old": "                    initial=\"hidden\"\n",
        "new": "                    initial={reducedMotion ? false : \"hidden\"}\n"
      },
      {
        "at": 176,
        "old": "                    exit=\"hidden\"\n",
        "new": "                    exit=\"exit\"\n"
      },
      {
        "at": 185,
        "old": "                        variants={backdropVariants}\n",
        "new": "                        variants={reducedMotion ? instant : backdropVariants}\n"
      },
      {
        "at": 195,
        "old": "                            rounded-2xl nex-fd-overlay-shadow\n",
        "new": "                            nex-fd-evo-overlay-radius nex-fd-overlay-shadow\n"
      },
      {
        "at": 199,
        "old": "                        variants={dialogVariants}\n",
        "new": "                        variants={reducedMotion ? instant : dialogVariants}\n"
      },
      {
        "at": 205,
        "old": "                            <div className=\"flex items-center gap-2 px-5 py-4 border-b nex-fd-overlay-divider w-full\">\n",
        "new": "                            <div className=\"flex items-center gap-2 nex-fd-evo-dialog-header nex-fd-evo-material-satin border-b nex-fd-overlay-divider w-full\">\n"
      },
      {
        "at": 207,
        "old": "                                <h2 className=\"text-lg font-semibold nex-fd-overlay-text w-full\">\n",
        "new": "                                <h2 className=\"nex-fd-evo-dialog-title nex-fd-overlay-text w-full\">\n"
      },
      {
        "at": 214,
        "old": "                        <div className={`flex-1 ${overflow ? \"overflow-y-auto\" : \"overflow-y-hidden\"} px-5 py-4 nex-fd-overlay-secondary`}>\n",
        "new": "                        <div className={`flex-1 ${overflow ? \"overflow-y-auto\" : \"overflow-y-hidden\"} nex-fd-evo-dialog-body nex-fd-overlay-secondary`}>\n"
      },
      {
        "at": 220,
        "old": "                            <div className=\"flex items-center justify-end gap-2 px-5 py-4 border-t nex-fd-overlay-divider\">\n",
        "new": "                            <div className=\"flex items-center justify-end gap-2 nex-fd-evo-dialog-actions border-t nex-fd-overlay-divider\">\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/box/FDSkeleton.tsx": {
    "before": "f05ab889a3dd2d22d9076d1099696263d0c8f55f549ebbc33ba258db96a01430",
    "after": "7276c8d77f8fcbe526d116aa1853f00c586a20b4911fc4c9a71f575dc283e21d",
    "edits": [
      {
        "at": 14,
        "old": " * - è nativo Tailwind\n * - non richiede keyframes custom\n * - è stabile e consistente cross-browser\n",
        "new": " * - usa la presentazione condivisa del Theme System\n * - rispetta prefers-reduced-motion\n * - mantiene inalterate le dimensioni del caller\n"
      },
      {
        "at": 75,
        "old": "    rect: \"rounded\",\n",
        "new": "    rect: \"nex-fd-evo-skeleton-rect\",\n"
      },
      {
        "at": 82,
        "old": "    pulse: \"animate-pulse\",\n",
        "new": "    pulse: \"nex-fd-evo-skeleton-pulse\",\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/buttons/FDIconButton.tsx": {
    "before": "2338defa84f85ff850a0cd1825005a3328dac5cf5661061ac0e1665403b0e5a1",
    "after": "1663efc5b2fd2048ac544a2caa3a6940691280b725c5b00cdb028ec13a61a35a",
    "edits": [
      {
        "at": 200,
        "old": "",
        "new": "                    {badgeRander}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/menu/ContextMenu.tsx": {
    "before": "39910f244c633d92ebb1d27735211c8af63300be9426e15b3e27f80728d7800f",
    "after": "e5b382978d02739af9d16e79c1f1c18f45b7f9717992b1905db434674ca23fe0",
    "edits": [
      {
        "at": 8,
        "old": "import { AnimatePresence, motion } from \"framer-motion\";\n",
        "new": "import { AnimatePresence, motion, useReducedMotion } from \"framer-motion\";\n"
      },
      {
        "at": 392,
        "old": "",
        "new": "    const reducedMotion = useReducedMotion();\n    const instantMotion = disableOpenAnimation || reducedMotion;\n"
      },
      {
        "at": 622,
        "old": "                initial={disableOpenAnimation ? false : { scale: 0.96, opacity: 0 }}\n",
        "new": "                initial={instantMotion ? false : { scale: 0.985, opacity: 0 }}\n"
      },
      {
        "at": 624,
        "old": "                exit={disableOpenAnimation ? { scale: 1, opacity: 1 } : { scale: 0.96, opacity: 0 }}\n                transition={disableOpenAnimation ? { duration: 0 } : { type: \"spring\", stiffness: 420, damping: 32, mass: 0.55 }}\n",
        "new": "                exit={instantMotion ? { scale: 1, opacity: 1 } : { scale: 0.985, opacity: 0 }}\n                transition={instantMotion ? { duration: 0 } : { duration: 0.16, ease: \"easeOut\" }}\n"
      },
      {
        "at": 627,
        "old": "                    \"fixed z-[1500] rounded-lg border nex-fd-menu-surface\",\n",
        "new": "                    \"fixed z-[1500] nex-fd-evo-menu nex-fd-evo-material-glass border nex-fd-menu-surface\",\n"
      },
      {
        "at": 662,
        "old": "                                    whileTap={{ scale: 0.98, transition: { duration: 0.06 } }}\n",
        "new": "                                    whileTap={instantMotion ? undefined : { scale: 0.98, transition: { duration: 0.06 } }}\n"
      },
      {
        "at": 667,
        "old": "                                        \"flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm\",\n",
        "new": "                                        \"flex w-full items-center gap-2 nex-fd-evo-menu-item px-3 py-2 text-left text-sm\",\n"
      },
      {
        "at": 720,
        "old": "                                initial={disableOpenAnimation ? false : { scale: 0.98, opacity: 0 }}\n",
        "new": "                                initial={instantMotion ? false : { scale: 0.985, opacity: 0 }}\n"
      },
      {
        "at": 722,
        "old": "                                exit={disableOpenAnimation ? { scale: 1, opacity: 1 } : { scale: 0.98, opacity: 0 }}\n                                transition={disableOpenAnimation ? { duration: 0 } : {\n                                    type: \"spring\",\n                                    stiffness: 420,\n                                    damping: 32,\n                                    mass: 0.55,\n                                }}\n                                className={`fixed z-[1501] rounded-lg border p-2 nex-fd-menu-surface overflow-y-auto ${submenuPresentation === \"legacy-dark\" ? \"nex-fd-menu-legacy-dark\" : \"\"}`}\n",
        "new": "                                exit={instantMotion ? { scale: 1, opacity: 1 } : { scale: 0.985, opacity: 0 }}\n                                transition={instantMotion ? { duration: 0 } : { duration: 0.16, ease: \"easeOut\" }}\n                                className={`fixed z-[1501] nex-fd-evo-menu nex-fd-evo-material-glass border p-2 nex-fd-menu-surface overflow-y-auto ${submenuPresentation === \"legacy-dark\" ? \"nex-fd-menu-legacy-dark\" : \"\"}`}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/panels/SidePanelShell.tsx": {
    "before": "5e62c28abfe5848683735c0a3885d63b2bedf79bd406fd1446135da26706abe5",
    "after": "5866c1f4526d7632af20ec45305732f43b4a23f31d8c7b37947e8986229a8392",
    "edits": [
      {
        "at": 2,
        "old": "import { motion, type Variants } from \"framer-motion\";\n",
        "new": "import { motion, useReducedMotion, type Variants } from \"framer-motion\";\n"
      },
      {
        "at": 17,
        "old": "            type: \"spring\",\n            stiffness: 420,\n            damping: 34,\n            mass: 0.9,\n",
        "new": "            duration: 0.26,\n            ease: \"easeOut\",\n"
      },
      {
        "at": 26,
        "old": "            type: \"spring\",\n            stiffness: 360,\n            damping: 32,\n            mass: 0.9,\n",
        "new": "            duration: 0.26,\n            ease: \"easeOut\",\n"
      },
      {
        "at": 94,
        "old": "",
        "new": "    const reducedMotion = useReducedMotion();\n    const panelVariants = reducedMotion ? {\n        hidden: { x: 0, opacity: 0, transition: { duration: 0 } },\n        visible: { x: 0, scale: 1, opacity: 1, transition: { duration: 0 } },\n        background: { x: 56, scale: 0.94, opacity: 0.7, transition: { duration: 0 } },\n        exit: { opacity: 0, transition: { duration: 0 } },\n    } : slideFromRightVariants;\n    const bodyVariants = reducedMotion ? {\n        front: { opacity: 1, filter: \"none\", transition: { duration: 0 } },\n        background: { opacity: 0, filter: \"none\", transition: { duration: 0 } },\n    } : contentVariants;\n"
      },
      {
        "at": 108,
        "old": "            initial=\"hidden\"\n",
        "new": "            initial={reducedMotion ? false : \"hidden\"}\n"
      },
      {
        "at": 111,
        "old": "            variants={slideFromRightVariants}\n",
        "new": "            variants={panelVariants}\n"
      },
      {
        "at": 132,
        "old": "            <header className=\"flex items-center justify-between px-5 py-4 border-b nex-fd-overlay-divider\">\n",
        "new": "            <header className=\"flex items-center justify-between nex-fd-evo-drawer-header nex-fd-evo-material-satin border-b nex-fd-overlay-divider\">\n"
      },
      {
        "at": 135,
        "old": "                        <h2 className=\"text-sm font-semibold tracking-tight nex-fd-overlay-text truncate\">\n",
        "new": "                        <h2 className=\"nex-fd-evo-drawer-title tracking-tight nex-fd-overlay-text truncate\">\n"
      },
      {
        "at": 154,
        "old": "            <div className={clsx(\"relative flex-1 px-5 py-4\", bodyScrollable ? \"overflow-y-auto\" : \"overflow-hidden\", bodyClassName)} >\n",
        "new": "            <div className={clsx(\"relative flex-1 nex-fd-evo-drawer-body\", bodyScrollable ? \"overflow-y-auto\" : \"overflow-hidden\", bodyClassName)} >\n"
      },
      {
        "at": 158,
        "old": "                    variants={contentVariants}\n",
        "new": "                    variants={bodyVariants}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/search/FDSearchPanel.tsx": {
    "before": "ce343836e81ef3054138d55c68e04bb55671c9dd1c68182e0c273db8b6f539b8",
    "after": "fed2b8a693f4566380d516a193b08daca34c08e29f63bef3b97cc922b21fe5d7",
    "edits": [
      {
        "at": 1,
        "old": "import { motion, AnimatePresence } from \"framer-motion\";\n",
        "new": "import { motion, AnimatePresence, useReducedMotion } from \"framer-motion\";\n"
      },
      {
        "at": 185,
        "old": "",
        "new": "    const reducedMotion = useReducedMotion();\n"
      },
      {
        "at": 322,
        "old": "                            } transition-all`}\n",
        "new": "                            } ${reducedMotion ? \"\" : \"transition-all\"}`}\n"
      },
      {
        "at": 328,
        "old": "                            initial={{ opacity: 0, y: 6, scale: 0.98 }}\n",
        "new": "                            initial={reducedMotion ? false : { opacity: 0, y: 6, scale: 0.985 }}\n"
      },
      {
        "at": 330,
        "old": "                            exit={{ opacity: 0, y: 6, scale: 0.98 }}\n",
        "new": "                            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.985 }}\n                            transition={{ duration: reducedMotion ? 0 : 0.24, ease: \"easeOut\" }}\n"
      },
      {
        "at": 340,
        "old": "                                <div className=\"px-4 py-3 border-b nex-fd-overlay-divider\">\n",
        "new": "                                <div className=\"nex-fd-evo-dialog-header nex-fd-evo-material-satin border-b nex-fd-overlay-divider\">\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/share/FDSharePanel.tsx": {
    "before": "326f6b102aef1541aa3c68878704b68d8ee984a6f6f588e670f2590d70602bdc",
    "after": "be814a5f86baf867282066de335c27921bf5227c84cf6d1b726e0986bb864ea8",
    "edits": [
      {
        "at": 1,
        "old": "import { AnimatePresence, motion } from \"framer-motion\";\n",
        "new": "import { AnimatePresence, motion, useReducedMotion } from \"framer-motion\";\n"
      },
      {
        "at": 116,
        "old": "",
        "new": "    const reducedMotion = useReducedMotion();\n"
      },
      {
        "at": 159,
        "old": "                        initial={{ opacity: 0 }}\n",
        "new": "                        initial={reducedMotion ? false : { opacity: 0 }}\n"
      },
      {
        "at": 162,
        "old": "",
        "new": "                        transition={{ duration: reducedMotion ? 0 : 0.24, ease: \"easeOut\" }}\n"
      },
      {
        "at": 175,
        "old": "                            initial={{ y: 24, opacity: 0 }}\n                            animate={{ y: 0, opacity: 1, transition: { type: \"spring\", stiffness: 380, damping: 30 } }}\n                            exit={{ y: 24, opacity: 0 }}\n",
        "new": "                            initial={reducedMotion ? false : { y: 12, opacity: 0 }}\n                            animate={{ y: 0, opacity: 1, transition: { duration: reducedMotion ? 0 : 0.24, ease: \"easeOut\" } }}\n                            exit={reducedMotion ? { opacity: 0, transition: { duration: 0 } } : { y: 12, opacity: 0 }}\n"
      },
      {
        "at": 184,
        "old": "                                <div className=\"flex items-center gap-3 p-3 md:p-4 border-b nex-fd-overlay-divider\">\n",
        "new": "                                <div className=\"flex items-center gap-3 nex-fd-evo-dialog-header nex-fd-evo-material-satin border-b nex-fd-overlay-divider\">\n"
      },
      {
        "at": 230,
        "old": "                                <div className=\"flex items-center justify-end gap-2 p-3 md:p-4 border-t nex-fd-overlay-divider\">\n",
        "new": "                                <div className=\"flex items-center justify-end gap-2 nex-fd-evo-dialog-actions border-t nex-fd-overlay-divider\">\n"
      }
    ]
  },
  "packages/theme-system/src/fdEvolutionPresentation.ts": {
    "before": "4639a67df415fdfea262574b8b3bd3b3bfcf06d356029272624646c37d809f19",
    "after": "9d9ebad29896ddbe3e8958cced22c52596bdfb7a35a1a5a4ac26fe5428944e42",
    "edits": [
      {
        "at": 3,
        "old": "",
        "new": "import { getFDEvolutionTokens } from \"./fdEvolutionTokens\";\n"
      },
      {
        "at": 7,
        "old": "",
        "new": "const materials = getFDEvolutionTokens();\n"
      },
      {
        "at": 27,
        "old": "",
        "new": "        \"--nex-fd-overlay-radius\": px(g.radius.overlay),\n        \"--nex-fd-material-solid\": materials[\"--nex-material-solid\"],\n        \"--nex-fd-material-satin\": materials[\"--nex-material-satin\"],\n        \"--nex-fd-material-glass-fallback\": materials[\"--nex-material-glass-fallback\"],\n        \"--nex-fd-material-glass\": materials[\"--nex-material-glass\"],\n        \"--nex-fd-material-glass-blur\": materials[\"--nex-material-glass-blur\"],\n"
      },
      {
        "at": 67,
        "old": "",
        "new": "    // Operational chrome: scope to actual FD primitives and the measured table engine.\n    // No row-height, column-width, scroll, or virtualization override.\n    \":where(.nex-fd-evo-overlay-radius)\": { borderRadius: v(\"overlay-radius\") },\n    \":where(.nex-fd-evo-surface)\": { transition },\n    \":where(.nex-fd-evo-material-solid)\": { backgroundColor: v(\"material-solid\"), backgroundImage: \"none\" },\n    \".nex-fd-evo-material-satin\": { backgroundImage: v(\"material-satin\") },\n    \".nex-fd-evo-material-glass:not(.nex-fd-menu-legacy-dark)\": { backgroundColor: v(\"material-glass-fallback\") },\n    \"@supports (backdrop-filter: blur(1px)) and (background-color: color-mix(in srgb, currentColor, transparent))\": {\n        \".nex-fd-evo-material-glass:not(.nex-fd-menu-legacy-dark)\": {\n            backgroundColor: v(\"material-glass\"), backdropFilter: `blur(${v(\"material-glass-blur\")})`,\n        },\n    },\n    \":where(.nex-fd-evo-dialog-header, .nex-fd-evo-dialog-actions, .nex-fd-evo-drawer-header)\": { padding: `${v(\"space-lg\")} ${v(\"space-xl\")}`, flexShrink: 0 },\n    \":where(.nex-fd-evo-dialog-body, .nex-fd-evo-drawer-body)\": { padding: `${v(\"space-lg\")} ${v(\"space-xl\")}`, minHeight: 0 },\n    \":where(.nex-fd-evo-dialog-title)\": { fontSize: v(\"section-size\"), lineHeight: 1.25, fontWeight: 600, minWidth: 0, flex: 1, overflowWrap: \"anywhere\" },\n    \":where(.nex-fd-evo-drawer-title)\": { fontSize: `calc(${v(\"body-size\")} + ${v(\"space-xs\")})`, lineHeight: 1.35, fontWeight: 600 },\n    \".nex-fd-evo-dialog-header\": { borderTopLeftRadius: \"inherit\", borderTopRightRadius: \"inherit\" },\n    \".nex-fd-evo-dialog-actions\": { borderBottomLeftRadius: \"inherit\", borderBottomRightRadius: \"inherit\", backgroundColor: \"var(--nex-color-surface-subtle)\" },\n    \":where(.nex-fd-evo-drawer-header)\": { borderTopLeftRadius: \"inherit\", borderTopRightRadius: \"inherit\" },\n    \":where(.nex-fd-evo-menu)\": { borderRadius: v(\"panel-radius\") },\n    \":where(.nex-fd-evo-menu-item)\": { borderRadius: v(\"control-radius\"), minHeight: v(\"control-height\"), transition },\n    \".nex-fd-evo-table.MuiCard-root\": { borderRadius: v(\"panel-radius\"), boxShadow: \"0 0 0 1px var(--nex-color-border)\" },\n    \".nex-fd-evo-table-header\": { backgroundImage: v(\"material-satin\"), boxShadow: \"inset 0 -1px 0 var(--nex-color-border)\" },\n    \".nex-fd-evo-table .nex-table-label\": { fontWeight: 600, letterSpacing: \".015em\" },\n    \".nex-fd-evo-table .nex-table-row\": { transition: `box-shadow ${timing}` },\n    \".nex-fd-evo-table .nex-table-row:not(.nex-table-row-selected):hover\": { boxShadow: \"inset 0 0 0 1px var(--nex-color-border-strong)\" },\n    \".nex-fd-evo-table .nex-table-row.nex-table-row-selected\": { boxShadow: \"inset 3px 0 0 var(--nex-color-accent)\" },\n    \".nex-fd-evo-table-footer\": { backgroundColor: \"var(--nex-color-surface-subtle)\", minWidth: 0 },\n    \".nex-table-group-label\": { backgroundColor: \"var(--nex-color-surface)\", boxShadow: \"inset 0 -1px 0 var(--nex-color-border)\" },\n    // Only actual operational tab implementations with an existing selected predicate.\n    \":where(.nex-op-analytics-tab-active, .nex-op-analytics-tab-idle, .nex-op-workplane-tab-active, .nex-op-workplane-tab-idle, .nex-op-coface-tab-active)\": { transition },\n    \".nex-fd-button.nex-op-analytics-tab-active[aria-selected=true]\": { backgroundColor: \"var(--nex-color-accent-soft)\" },\n    \".nex-op-workplane-tab-active[aria-selected=true]\": { backgroundColor: \"var(--nex-color-accent-soft)\" },\n    \".nex-fd-button.nex-op-coface-tab-active[aria-selected=true]\": { boxShadow: \"inset 0 -2px 0 var(--nex-color-accent)\" },\n    \":where(.nex-fd-evo-skeleton-rect)\": { borderRadius: v(\"control-radius\") },\n    \"@keyframes nexFdSkeletonPulse\": { \"0%, 100%\": { opacity: 1 }, \"50%\": { opacity: .58 } },\n    \".nex-fd-evo-skeleton-pulse\": { animation: \"nexFdSkeletonPulse 1.8s ease-in-out infinite\" },\n    \"@media (max-width: 480px)\": {\n        \":where(.nex-fd-evo-dialog-header, .nex-fd-evo-dialog-actions, .nex-fd-evo-dialog-body, .nex-fd-evo-drawer-header, .nex-fd-evo-drawer-body)\": { padding: v(\"space-md\") },\n    },\n"
      },
      {
        "at": 112,
        "old": "        \":where(.nex-fd-evo-action, .nex-fd-evo-spinner)\": { animation: \"none !important\" },\n",
        "new": "        \":where(.nex-fd-evo-action, .nex-fd-evo-spinner, .nex-fd-evo-skeleton-pulse)\": { animation: \"none !important\" },\n        \":where(.nex-fd-evo-surface, .nex-fd-evo-menu-item, .nex-fd-evo-table .nex-table-row, .nex-op-analytics-tab-active, .nex-op-analytics-tab-idle, .nex-op-workplane-tab-active, .nex-op-workplane-tab-idle, .nex-op-coface-tab-active)\": { transition: \"none !important\" },\n"
      }
    ]
  },
  "packages/ui-feedback/src/spinner.tsx": {
    "before": "bab4de04d90056b970a03dcecb75c024bd8b10c4d74061ddeac6d7cc37873346",
    "after": "aa88564467d5a8815364f14fb036b2fe63a501713b858fd2f8b52206afc381d3",
    "edits": [
      {
        "at": 0,
        "old": "import { motion } from \"framer-motion\";\n",
        "new": "import { motion, useReducedMotion } from \"framer-motion\";\n"
      },
      {
        "at": 9,
        "old": "const Spinner: React.FC<SpinnerProps> = ({ size = 50, color = \"var(--nex-color-accent)\", className = \"\" }) => (\n    <motion.div\n",
        "new": "const Spinner: React.FC<SpinnerProps> = ({ size = 50, color = \"var(--nex-color-accent)\", className = \"\" }) => {\n    const reducedMotion = useReducedMotion();\n    return <motion.div\n"
      },
      {
        "at": 18,
        "old": "        animate={{ rotate: 360 }}\n",
        "new": "        animate={{ rotate: reducedMotion ? 0 : 360 }}\n"
      },
      {
        "at": 20,
        "old": "            repeat: Infinity,\n",
        "new": "            repeat: reducedMotion ? 0 : Infinity,\n"
      },
      {
        "at": 22,
        "old": "            duration: 1,\n",
        "new": "            duration: reducedMotion ? 0 : 1,\n"
      },
      {
        "at": 43,
        "old": "    </motion.div>\n);\n",
        "new": "    </motion.div>;\n};\n"
      }
    ]
  }
};
function undoOperational(f,s) {
    s=require('./fd-rollout-contract.cjs').undoRollout(f,s);
    s=s.replace(/\r\n/g,'\n');
    const e=contracts[f]; if(!e)return s;
    assert.equal(hash(s),e.after,f+' P05.4/5 postimage drift');
    const lines=s.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(const edit of [...e.edits].reverse()) {
        const n=edit.new.match(/[^\n]*\n|[^\n]+$/g)||[];
        const o=edit.old.match(/[^\n]*\n|[^\n]+$/g)||[];
        assert.equal(lines.slice(edit.at,edit.at+n.length).join(''),edit.new,f);
        lines.splice(edit.at,n.length,...o);
    }
    const old=lines.join(''); assert.equal(hash(old),e.before,f+' P05.4/5 preimage drift'); return old;
}
module.exports={contracts,undoOperational};
