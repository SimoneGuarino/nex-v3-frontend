const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const hash = s => crypto.createHash('sha256').update(s).digest('hex');
// Exact, approved P07 source deltas. Historical contracts are replayed on verified preimages.
const contracts = {
  "apps/nex-legacy/src/examples/Sidenav/SidebarGroup.tsx": {
    "before": "ddd0404297f5a19a675d7da56471379921bfb168f693245b8be49f4cee023943",
    "after": "55a91c0428ff1a603adedaf978f6ce40030896746af5b56e80b5245ceb684acd",
    "edits": [
      {
        "at": 3,
        "old": "import useMediaQuery from '@mui/material/useMediaQuery';\n",
        "new": "import { getFunctionalMotionSpec, useNexReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 6,
        "old": "    const reduceMotion = useMediaQuery(\"(prefers-reduced-motion: reduce)\");\n",
        "new": "    const reduceMotion = useNexReducedMotion();\n"
      },
      {
        "at": 17,
        "old": "        {compact ? <Popover transitionDuration={reduceMotion ? 0 : \"auto\"} open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'top', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'left' }} PaperProps={{ className: 'nex-adaptive-flyout', role: 'dialog', 'aria-label': label }}>\n",
        "new": "        {compact ? <Popover transitionDuration={getFunctionalMotionSpec(\"overlay\", reduceMotion).durationMs} open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'top', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'left' }} PaperProps={{ className: 'nex-adaptive-flyout', role: 'dialog', 'aria-label': label }}>\n"
      },
      {
        "at": 19,
        "old": "        </Popover> : <Collapse in={open} timeout={reduceMotion ? 0 : { enter: 240, exit: 200 }} easing={{ enter: \"cubic-bezier(.2,.8,.2,1)\", exit: \"ease-in-out\" }} mountOnEnter unmountOnExit>\n",
        "new": "        </Popover> : <Collapse in={open} timeout={{ enter: getFunctionalMotionSpec(\"overlay\", reduceMotion).durationMs, exit: getFunctionalMotionSpec(\"dismiss\", reduceMotion).durationMs }} easing={{ enter: getFunctionalMotionSpec(\"overlay\", false, \"navigation\").cssEase, exit: getFunctionalMotionSpec(\"dismiss\", false, \"exit\").cssEase }} mountOnEnter unmountOnExit>\n"
      }
    ]
  },
  "apps/nex-legacy/src/examples/Sidenav/adaptiveNavigation.css": {
    "before": "8c3ec313c8a0b067a5f7865ae19d1a0189c290e452cf84b1857c820faa43f9a7",
    "after": "def04c9074897e2c94ff6f8fc964e676c384a3142bdf3adac41816181d2a3ecd",
    "edits": [
      {
        "at": 72,
        "old": "    --nex-navigation-motion-fast: 160ms;\n    --nex-navigation-motion-spatial: 260ms;\n    --nex-navigation-motion-ease: cubic-bezier(.2,.8,.2,1);\n",
        "new": "    --nex-navigation-motion-fast: var(--nex-fd-motion-hover);\n    --nex-navigation-motion-spatial: var(--nex-fd-motion-spatial);\n    --nex-navigation-motion-ease: var(--nex-fd-motion-ease-navigation);\n"
      },
      {
        "at": 93,
        "old": "    animation: nex-navigation-light-passage 600ms var(--nex-navigation-motion-ease) both;\n",
        "new": "    animation: nex-navigation-light-passage var(--nex-fd-motion-signature) var(--nex-navigation-motion-ease) both;\n"
      },
      {
        "at": 101,
        "old": ".nex-adaptive-team-text.is-changing { animation: nex-navigation-team-arrival 220ms var(--nex-navigation-motion-ease) both; }\n",
        "new": ".nex-adaptive-team-text.is-changing { animation: nex-navigation-team-arrival var(--nex-fd-motion-team) var(--nex-navigation-motion-ease) both; }\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/chat/Interaction.tsx": {
    "before": "5bf2764b14c89f96aa22308432246f22809f134c1d61344b29d2ac6fbca82995",
    "after": "12f6972db9c0cf4e23aae2bf844e36bf55aebc24c73e488fd3151f66d6e1946a",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalMotionSpec, getFunctionalTransition, useNexReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 53,
        "old": "",
        "new": "    const reducedMotion = useNexReducedMotion();\n"
      },
      {
        "at": 62,
        "old": "",
        "new": "        if (reducedMotion || REASONING_MESSAGES.length <= 1) return;\n"
      },
      {
        "at": 71,
        "old": "    }, [isActive]);\n",
        "new": "    }, [isActive, reducedMotion]);\n"
      },
      {
        "at": 78,
        "old": "            initial={{ opacity: 0, y: 6 }}\n",
        "new": "            initial={reducedMotion ? false : { opacity: 0.9, y: 4 }}\n"
      },
      {
        "at": 80,
        "old": "",
        "new": "            transition={getFunctionalTransition(\"feedback\", reducedMotion)}\n            role=\"status\"\n"
      },
      {
        "at": 86,
        "old": "                animate={{ rotate: 360 }}\n                transition={{ repeat: Infinity, duration: 8, ease: \"linear\" }}\n",
        "new": "                animate={{ rotate: reducedMotion ? 0 : 360 }}\n                transition={{ repeat: reducedMotion ? 0 : Infinity, duration: getFunctionalMotionSpec(\"reasoningCycle\", reducedMotion).duration, ease: \"linear\" }}\n"
      },
      {
        "at": 101,
        "old": "                            initial={{ opacity: 0, y: 4 }}\n",
        "new": "                            initial={reducedMotion ? false : { opacity: 0.9, y: 4 }}\n"
      },
      {
        "at": 103,
        "old": "                            exit={{ opacity: 0, y: -4 }}\n                            transition={{ duration: 0.25, ease: \"easeOut\" }}\n",
        "new": "                            exit={{ opacity: 0, y: reducedMotion ? 0 : -4 }}\n                            transition={getFunctionalTransition(\"overlay\", reducedMotion)}\n"
      },
      {
        "at": 184,
        "old": "",
        "new": "        const reducedMotion = useNexReducedMotion();\n"
      },
      {
        "at": 188,
        "old": "                initial={{ opacity: 0, y: 10 }}\n",
        "new": "                initial={reducedMotion || !isLast ? false : { opacity: 0.9, y: 4 }}\n"
      },
      {
        "at": 190,
        "old": "",
        "new": "                transition={getFunctionalTransition(\"feedback\", reducedMotion)}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/index.tsx": {
    "before": "5f14c77120ec9a7020ed53155e39d3aced1a4ffe0cdac230e91158a2a6222051",
    "after": "b17559216453352823273eb50e3e55e8946dc96edbe7544caac0d7e6a44e1bb1",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalTransition, useNexReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 261,
        "old": "",
        "new": "    const reducedMotion = useNexReducedMotion();\n"
      },
      {
        "at": 587,
        "old": "                transition: { duration: 0.5, ease: \"easeInOut\" },\n",
        "new": "                transition: getFunctionalTransition(\"windowMode\", reducedMotion, \"exit\"),\n"
      },
      {
        "at": 599,
        "old": "                transition: { duration: 0.5, ease: \"easeInOut\" },\n",
        "new": "                transition: getFunctionalTransition(\"windowMode\", reducedMotion, \"exit\"),\n"
      },
      {
        "at": 1143,
        "old": "                        <div className={`flex flex-col relative w-full h-full ${(!isEmbedded && showHistoryTab && !showSettings) ? 'pl-70' : 'pl-0'} transition-[padding] duration-300`}>\n",
        "new": "                        <div className={`flex flex-col relative w-full h-full ${(!isEmbedded && showHistoryTab && !showSettings) ? 'pl-70' : 'pl-0'} nex-motion-ai-history`}>\n"
      },
      {
        "at": 1178,
        "old": "                                    transition={{ duration: 0.4 }}\n",
        "new": "                                    transition={getFunctionalTransition(\"overlay\", reducedMotion)}\n"
      },
      {
        "at": 1186,
        "old": "                                    initial={{ opacity: 0 }}\n",
        "new": "                                    initial={reducedMotion ? false : { opacity: .9 }}\n"
      },
      {
        "at": 1188,
        "old": "",
        "new": "                                    transition={getFunctionalTransition(\"feedback\", reducedMotion)}\n"
      }
    ]
  },
  "apps/nex-legacy/src/layouts/AI/sideBar/index.tsx": {
    "before": "246291d8b4d69987663ff8e44e3217c2952da1ab7ae21620f8967c410c80fd66",
    "after": "da2bf39969ee99f33e300314221a9e5baed06220ade538c9f199aa47bcf9563f",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalTransition, useNexReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 95,
        "old": "",
        "new": "    const reducedMotion = useNexReducedMotion();\n"
      },
      {
        "at": 115,
        "old": "                    initial={{ x: -250, opacity: 0 }}\n",
        "new": "                    initial={reducedMotion ? false : { x: -250, opacity: 0 }}\n"
      },
      {
        "at": 117,
        "old": "                    exit={{ x: -250, opacity: 0 }}\n                    transition={{ duration: 0.3, ease: \"easeInOut\" }}\n",
        "new": "                    exit={{ x: reducedMotion ? 0 : -250, opacity: 0, transition: getFunctionalTransition(\"drawerExit\", reducedMotion, \"exit\") }}\n                    transition={getFunctionalTransition(\"spatial\", reducedMotion)}\n"
      },
      {
        "at": 124,
        "old": "                        initial={{ opacity: 0, y: -10 }}\n",
        "new": "                        initial={reducedMotion ? false : { opacity: .9, y: -4 }}\n"
      },
      {
        "at": 126,
        "old": "                        transition={{ duration: 0.6, ease: \"easeOut\" }}\n",
        "new": "                        transition={getFunctionalTransition(\"feedback\", reducedMotion)}\n"
      }
    ]
  },
  "apps/nex-legacy/src/legacy/LegacyRoutesHost.tsx": {
    "before": "e24a36734ea4f678091f580b760788e7cc6fbbf7206b8d466221bcae78d12b16",
    "after": "8ac19eeb560f1f1ce58f486ba8019ad89d933ab8019312e86f5f38f9dad93362",
    "edits": [
      {
        "at": 40,
        "old": "            <Suspense fallback={<div className=\"min-h-[60vh] px-6 py-8 text-sm nex-op-muted\">Caricamento modulo...</div>}>\n",
        "new": "            <Suspense fallback={<div className=\"min-h-[60vh] px-6 py-8 text-sm nex-op-muted nex-motion-route-loading\">Caricamento modulo...</div>}>\n"
      },
      {
        "at": 48,
        "old": "            <div className=\"min-h-[60vh] px-6 py-8 text-sm nex-op-muted\">\n",
        "new": "            <div className=\"min-h-[60vh] px-6 py-8 text-sm nex-op-muted nex-motion-route-loading\">\n"
      }
    ]
  },
  "apps/shell/package.json": {
    "before": "3afbc1bf4d11060e3f7449775671573d440c6f92d56bef48ee25ff9b8f2eb8dc",
    "after": "95f56d10f9c438d63e24e799934d461e5128d1fc3a896c24518d8e1b6bd6500a",
    "edits": [
      {
        "at": 6,
        "old": "    \"predev\": \"npm run build -w @nex/shared-platform && npm run build -w @nex/utils && npm run build -w @nex/ui-feedback && npm run build -w @nex/realtime-core && npm run build -w @nex/realtime-store && npm run build -w @nex/fd-ui && npm run build -w @nex/theme-system\",\n",
        "new": "    \"predev\": \"npm run build -w @nex/theme-system && npm run build -w @nex/shared-platform && npm run build -w @nex/utils && npm run build -w @nex/ui-feedback && npm run build -w @nex/realtime-core && npm run build -w @nex/realtime-store && npm run build -w @nex/fd-ui\",\n"
      }
    ]
  },
  "apps/shell/src/commands/commandCenter.css": {
    "before": "dc924e6ff5d1247e383c312278407f9e9f8f9aed622b6f5a5f8f2ea76423c330",
    "after": "7647ddb9cf9c736bae793749ca7fe8b222415aa83c10e2b4e7403ee1cee3f358",
    "edits": [
      {
        "at": 15,
        "old": ".nex-command-dialog[open] { display: flex; flex-direction: column; animation: nex-command-enter var(--nex-fd-motion-overlay) ease-out both; }\n",
        "new": ".nex-command-dialog[open] { display: flex; flex-direction: column; animation: nex-command-enter var(--nex-fd-motion-overlay) var(--nex-fd-motion-ease-out) both; }\n"
      },
      {
        "at": 23,
        "old": ".nex-command-option { display: flex; align-items: center; min-height: var(--nex-fd-row-height); gap: var(--nex-fd-space-md); padding: var(--nex-fd-space-sm) var(--nex-fd-space-md); border-radius: var(--nex-fd-control-radius); cursor: pointer; transition: background-color var(--nex-fd-motion-hover) ease, color var(--nex-fd-motion-hover) ease; }\n",
        "new": ".nex-command-option { display: flex; align-items: center; min-height: var(--nex-fd-row-height); gap: var(--nex-fd-space-md); padding: var(--nex-fd-space-sm) var(--nex-fd-space-md); border-radius: var(--nex-fd-control-radius); cursor: pointer; transition: background-color var(--nex-fd-motion-hover) var(--nex-fd-motion-ease-out), color var(--nex-fd-motion-hover) var(--nex-fd-motion-ease-out); }\n"
      }
    ]
  },
  "apps/shell/src/panels/GlobalPanelHost.tsx": {
    "before": "f22ee067ab962eb71bfb5e9d7f3e294fd81520208cc8e5df0513c4d7d14d6b40",
    "after": "fded35dcbc1e2e97943fa7e9ba8e1a367db367de000e7e78442791280d0146ed",
    "edits": [
      {
        "at": 231,
        "old": "                \"flex min-h-0 flex-col overflow-hidden\",\n",
        "new": "                \"flex min-h-0 flex-col overflow-hidden nex-motion-panel-arrival\",\n"
      }
    ]
  },
  "apps/shell/src/shell/adaptiveShell.css": {
    "before": "5bdfaab941ab9e43d8c84b27ce443738cdb900c7b1a4940b56117c7853ce5777",
    "after": "1f71ef3a157567aacd7738d3c9719d1681e688c0c888f0332ebc5dca81951d42",
    "edits": [
      {
        "at": 17,
        "old": "",
        "new": "\n.nex-shell-adaptive-header, .nex-shell-adaptive-sidebar, .nex-shell-adaptive-profile, .nex-shell-adaptive-header .nex-workspace-nav { transition: background-color var(--nex-fd-motion-hover) var(--nex-fd-motion-ease-out), border-color var(--nex-fd-motion-hover) var(--nex-fd-motion-ease-out); }\n@media (prefers-reduced-motion: reduce) { .nex-shell-adaptive-header, .nex-shell-adaptive-sidebar, .nex-shell-adaptive-profile, .nex-shell-adaptive-header .nex-workspace-nav { transition: none; } }\n"
      }
    ]
  },
  "package-lock.json": {
    "before": "30a71f63cf68238b37caade881c16a2084ef86ff003739139b3cee52d629d7cd",
    "after": "0a8b7b581dbcd9236546967549ba144ca94aaa7863d740005c674ace7fb3e7d4",
    "edits": [
      {
        "at": 18034,
        "old": "",
        "new": "                \"@nex/theme-system\": \"*\",\n"
      },
      {
        "at": 18086,
        "old": "",
        "new": "            \"dependencies\": {\n                \"@nex/theme-system\": \"*\"\n            },\n"
      }
    ]
  },
  "packages/fd-ui/package.json": {
    "before": "5155ab83877e4381a5d51b30966b2718fbfb7a43e06994e64348ecd9d11e15be",
    "after": "1cf112c8fc7245ef7a7bb642faaf4f657aef35e1faa1fc6a046310b2c2291d6c",
    "edits": [
      {
        "at": 21,
        "old": "",
        "new": "        \"@nex/theme-system\": \"*\",\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/box/FDBackdrop.tsx": {
    "before": "5d3659ca935dff84763c8b47869f82f4d919f186511f5facde4ffcdc7dc2525c",
    "after": "76ad74c30f4bb7ae6610d9e40990955be5b15e80d7cf13184ff8c9ff52ecc02e",
    "edits": [
      {
        "at": 0,
        "old": "import { motion, useReducedMotion } from \"framer-motion\";\n",
        "new": "import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from \"@nex/theme-system\";\nimport { motion } from \"framer-motion\";\n"
      },
      {
        "at": 11,
        "old": "        transition={{ duration: reducedMotion ? 0 : 0.24, ease: \"easeOut\" }}\n",
        "new": "        transition={getFunctionalTransition(\"overlay\", reducedMotion)}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/box/FDDialog.tsx": {
    "before": "87019d99e8a4e33c7f27c88ae7f6dd9f46de94bc6b9f1bffce07de894dcbfb7e",
    "after": "d6da0bb8ce2d9ab193f964a47687f6253e5a130c644168401a6f095dc64ec0f2",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 8,
        "old": "import { AnimatePresence, motion, useReducedMotion, type Variants } from \"framer-motion\";\n",
        "new": "import { AnimatePresence, motion, type Variants } from \"framer-motion\";\n"
      },
      {
        "at": 76,
        "old": "    visible: { opacity: 1, transition: { duration: 0.24 } },\n    exit: { opacity: 0, transition: { duration: 0.2 } },\n",
        "new": "    visible: { opacity: 1, transition: getFunctionalTransition(\"overlay\") },\n    exit: { opacity: 0, transition: getFunctionalTransition(\"dismiss\", false, \"exit\") },\n"
      },
      {
        "at": 81,
        "old": "    hidden: { opacity: 0, scale: 0.985, y: 8, transition: { duration: 0.2, ease: \"easeInOut\" } },\n    visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.24, ease: \"easeOut\" } },\n    exit: { opacity: 0, scale: 0.985, y: 8, transition: { duration: 0.2, ease: \"easeInOut\" } },\n",
        "new": "    hidden: { opacity: 0, scale: 0.985, y: 8, transition: getFunctionalTransition(\"dismiss\", false, \"exit\") },\n    visible: { opacity: 1, scale: 1, y: 0, transition: getFunctionalTransition(\"overlay\") },\n    exit: { opacity: 0, scale: 0.985, y: 8, transition: getFunctionalTransition(\"dismiss\", false, \"exit\") },\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/box/FDSkeleton.tsx": {
    "before": "7276c8d77f8fcbe526d116aa1853f00c586a20b4911fc4c9a71f575dc283e21d",
    "after": "368cbedff99fc9baed68772021209219e938c2a8d5e382bf69d5d29bfe89d3a9",
    "edits": [
      {
        "at": 358,
        "old": "        return <div className={className}>{loading ? skeleton : children}</div>;\n",
        "new": "        return <div className={clsx(className, !loading && \"nex-motion-content-ready\")}>{loading ? skeleton : children}</div>;\n"
      },
      {
        "at": 367,
        "old": "            <div className={loading ? \"hidden\" : \"block\"}>{children}</div>\n",
        "new": "            <div className={loading ? \"hidden\" : \"block nex-motion-content-ready\"}>{children}</div>\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/buttons/FDButton.tsx": {
    "before": "ab54b846420cc1bcc2934e7214897dc6bc14f29c9f6e9527b5e4401027a7cba0",
    "after": "9cdb72d7615ddfc9ac6183c8692a82bad2fd5400ce860b4879cd39272581ca9b",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 2,
        "old": "import { motion, useReducedMotion, type HTMLMotionProps, type Variants } from \"framer-motion\";\n",
        "new": "import { motion, type HTMLMotionProps, type Variants } from \"framer-motion\";\n"
      },
      {
        "at": 122,
        "old": "    tap: { scale: 0.98, transition: { duration: 0.15, ease: \"easeOut\" } },\n",
        "new": "    tap: { scale: 0.98, transition: getFunctionalTransition(\"press\") },\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/buttons/FDIconButton.tsx": {
    "before": "1663efc5b2fd2048ac544a2caa3a6940691280b725c5b00cdb028ec13a61a35a",
    "after": "0ab8c57d1c07a1937a52a13714905e648b706a86007b2846b0f429ed2f228e03",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 2,
        "old": "import { motion, useReducedMotion, type HTMLMotionProps, type Variants } from \"framer-motion\";\n",
        "new": "import { motion, type HTMLMotionProps, type Variants } from \"framer-motion\";\n"
      },
      {
        "at": 117,
        "old": "    initial: { scale: 0.96, opacity: 0 },\n    animate: { scale: 1, opacity: 1, transition: { duration: 0.15, ease: \"easeOut\" } },\n",
        "new": "    initial: { scale: 1, opacity: .9 },\n    animate: { scale: 1, opacity: 1, transition: getFunctionalTransition(\"press\") },\n"
      },
      {
        "at": 120,
        "old": "    tap: { scale: 0.98, transition: { duration: 0.15, ease: \"easeOut\" } },\n",
        "new": "    tap: { scale: 0.98, transition: getFunctionalTransition(\"press\") },\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/input/FDDate.tsx": {
    "before": "6e53d1b6185c33330e1466f2c91a4d0773969f00dedeb831acbcce8bc02a7b08",
    "after": "41db2e1c6bf38182febbd1341533f2c907cdf005a750b5f03b97b1b0ea295716",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 17,
        "old": "import { motion, useReducedMotion } from \"framer-motion\";\n",
        "new": "import { motion } from \"framer-motion\";\n"
      },
      {
        "at": 251,
        "old": "                            transition={{ duration: reducedMotion ? 0 : 0.16 }}\n",
        "new": "                            transition={getFunctionalTransition(\"quick\", reducedMotion)}\n"
      },
      {
        "at": 329,
        "old": "                        transition={{ duration: reducedMotion ? 0 : 0.16 }}\n",
        "new": "                        transition={getFunctionalTransition(\"quick\", reducedMotion)}\n"
      },
      {
        "at": 378,
        "old": "                        transition={{ duration: reducedMotion ? 0 : 0.16 }}\n",
        "new": "                        transition={getFunctionalTransition(\"quick\", reducedMotion)}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/input/FDInput.tsx": {
    "before": "27afb515b80fc6f53905166dd5aee754c370aa7677f9cc3ef02084fcf98e361a",
    "after": "7fd6375eb21a44ebc1ad84b5257acd57e38926c2b035b3bce6e1eedcee05811d",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 10,
        "old": "import { HTMLMotionProps, motion, useReducedMotion, Variants } from \"framer-motion\";\n",
        "new": "import { HTMLMotionProps, motion, Variants } from \"framer-motion\";\n"
      },
      {
        "at": 40,
        "old": "    initial: { opacity: 0, scale: 0.98 },\n",
        "new": "    initial: { opacity: 1, scale: 1 },\n"
      },
      {
        "at": 44,
        "old": "        transition: { type: \"spring\", stiffness: 300, damping: 24 },\n",
        "new": "        transition: getFunctionalTransition(\"quick\"),\n"
      },
      {
        "at": 47,
        "old": "        scale: 1.002,\n        transition: { type: \"spring\", stiffness: 400, damping: 22 },\n",
        "new": "        scale: 1,\n        transition: getFunctionalTransition(\"quick\"),\n"
      },
      {
        "at": 53,
        "old": "    rest: { y: 0, scale: 1, opacity: 0.9 },\n    float: { y: -21, scale: 0.85, opacity: 0.9, transition: { duration: 0.16 } },\n",
        "new": "    rest: { y: 0, scale: 1, opacity: 0.9, transition: getFunctionalTransition(\"quick\") },\n    float: { y: -21, scale: 0.85, opacity: 0.9, transition: getFunctionalTransition(\"quick\") },\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/input/FDSelect.tsx": {
    "before": "ad1e028cca703a2ce7a76abcd3b84271fb9bd17f000350d18869622c4fb22716",
    "after": "e8ebc42d0c08a349db30c947b7fb7e3fb09cc57329435a7f83af319cc4189e18",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 25,
        "old": "import { motion, useReducedMotion, Variants } from \"framer-motion\";\n",
        "new": "import { motion, Variants } from \"framer-motion\";\n"
      },
      {
        "at": 64,
        "old": "    show: { opacity: 1, scale: 1, y: 0, transition: { type: \"spring\", stiffness: 400, damping: 26 } },\n    exit: { opacity: 0, scale: 0.98, y: -2, transition: { duration: 0.12 } },\n",
        "new": "    show: { opacity: 1, scale: 1, y: 0, transition: getFunctionalTransition(\"quick\") },\n    exit: { opacity: 0, scale: 0.98, y: -2, transition: getFunctionalTransition(\"menuExit\", false, \"exit\") },\n"
      },
      {
        "at": 784,
        "old": "                        transition={{ duration: reducedMotion ? 0 : 0.16 }}\n",
        "new": "                        transition={getFunctionalTransition(\"quick\", reducedMotion)}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/input/FDTextArea.tsx": {
    "before": "a4e59b971c7508e950132a603a74ed2f85d0e25533601b4ea105bdc2c781dd00",
    "after": "5af0a0aaa35e5febd5edeb831994a17620f88149cc9ed043e60558daff74f02e",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 10,
        "old": "import { HTMLMotionProps, motion, useReducedMotion, Variants } from \"framer-motion\";\n",
        "new": "import { HTMLMotionProps, motion, Variants } from \"framer-motion\";\n"
      },
      {
        "at": 46,
        "old": "    initial: { opacity: 0, scale: 0.98 },\n",
        "new": "    initial: { opacity: 1, scale: 1 },\n"
      },
      {
        "at": 50,
        "old": "        transition: { type: \"spring\", stiffness: 300, damping: 24 },\n",
        "new": "        transition: getFunctionalTransition(\"quick\"),\n"
      },
      {
        "at": 53,
        "old": "        scale: 1.002,\n        transition: { type: \"spring\", stiffness: 400, damping: 22 },\n",
        "new": "        scale: 1,\n        transition: getFunctionalTransition(\"quick\"),\n"
      },
      {
        "at": 59,
        "old": "    rest: { y: 0, scale: 1, opacity: 0.9 },\n    float: { y: -21, scale: 0.85, opacity: 0.9, transition: { duration: 0.16 } },\n",
        "new": "    rest: { y: 0, scale: 1, opacity: 0.9, transition: getFunctionalTransition(\"quick\") },\n    float: { y: -21, scale: 0.85, opacity: 0.9, transition: getFunctionalTransition(\"quick\") },\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/input/MarkdownEditor.tsx": {
    "before": "198f2f749de88abdc8a6f8c46969e3325881c67b0f63585a9e1d451868c81707",
    "after": "12e111860e5606aa58e6c67b1305d7988a32561879e961f2def3ee51b4a3242c",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalTransition, useNexReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 120,
        "old": "",
        "new": "    const reducedMotion = useNexReducedMotion();\n"
      },
      {
        "at": 406,
        "old": "                        initial={{ opacity: 0 }}\n",
        "new": "                        initial={reducedMotion ? false : { opacity: 0 }}\n"
      },
      {
        "at": 408,
        "old": "                        exit={{ opacity: 0 }}\n",
        "new": "                        exit={{ opacity: 0, transition: getFunctionalTransition(\"dismiss\", reducedMotion, \"exit\") }}\n                        transition={getFunctionalTransition(\"overlay\", reducedMotion)}\n"
      },
      {
        "at": 414,
        "old": "                            initial={{ scale: 0.95, opacity: 0 }}\n",
        "new": "                            initial={reducedMotion ? false : { scale: 0.985, opacity: 0 }}\n"
      },
      {
        "at": 416,
        "old": "                            exit={{ scale: 0.95, opacity: 0 }}\n",
        "new": "                            exit={{ scale: reducedMotion ? 1 : 0.985, opacity: 0, transition: getFunctionalTransition(\"dismiss\", reducedMotion, \"exit\") }}\n                            transition={getFunctionalTransition(\"overlay\", reducedMotion)}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/input/RichTextEditor.tsx": {
    "before": "7e796270b872704abe00dd0dc3b8ba33dee8783d3961dce4d31887e8e669fef0",
    "after": "7acde46209ed5056a97f90d09b67a54c6e18d6dd1a240483293c5c537f10737a",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalTransition, useNexReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 290,
        "old": "",
        "new": "    const reducedMotion = useNexReducedMotion();\n"
      },
      {
        "at": 608,
        "old": "                        initial={{ opacity: 0 }}\n",
        "new": "                        initial={reducedMotion ? false : { opacity: 0 }}\n"
      },
      {
        "at": 610,
        "old": "                        exit={{ opacity: 0 }}\n",
        "new": "                        exit={{ opacity: 0, transition: getFunctionalTransition(\"dismiss\", reducedMotion, \"exit\") }}\n                        transition={getFunctionalTransition(\"overlay\", reducedMotion)}\n"
      },
      {
        "at": 615,
        "old": "                            initial={{ y: 12, opacity: 0 }}\n",
        "new": "                            initial={reducedMotion ? false : { y: 8, opacity: 0 }}\n"
      },
      {
        "at": 617,
        "old": "                            exit={{ y: 12, opacity: 0 }}\n",
        "new": "                            exit={{ y: reducedMotion ? 0 : 8, opacity: 0, transition: getFunctionalTransition(\"dismiss\", reducedMotion, \"exit\") }}\n                            transition={getFunctionalTransition(\"overlay\", reducedMotion)}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/menu/ContextMenu.tsx": {
    "before": "e5b382978d02739af9d16e79c1f1c18f45b7f9717992b1905db434674ca23fe0",
    "after": "9b242df6f5647a48ab324192cd83b52b7e9145509cc1bc17f01d5aab643fe458",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 9,
        "old": "import { AnimatePresence, motion, useReducedMotion } from \"framer-motion\";\n",
        "new": "import { AnimatePresence, motion } from \"framer-motion\";\n"
      },
      {
        "at": 626,
        "old": "                transition={instantMotion ? { duration: 0 } : { duration: 0.16, ease: \"easeOut\" }}\n",
        "new": "                transition={instantMotion ? { duration: 0 } : getFunctionalTransition(\"quick\")}\n"
      },
      {
        "at": 663,
        "old": "                                    whileTap={instantMotion ? undefined : { scale: 0.98, transition: { duration: 0.06 } }}\n",
        "new": "                                    whileTap={instantMotion ? undefined : { scale: 0.98, transition: getFunctionalTransition(\"menuTap\") }}\n"
      },
      {
        "at": 724,
        "old": "                                transition={instantMotion ? { duration: 0 } : { duration: 0.16, ease: \"easeOut\" }}\n",
        "new": "                                transition={instantMotion ? { duration: 0 } : getFunctionalTransition(\"quick\")}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/panels/SidePanelShell.tsx": {
    "before": "5866c1f4526d7632af20ec45305732f43b4a23f31d8c7b37947e8986229a8392",
    "after": "860d1eda567a0f6459c9b07015c2859ad75bb655c4c9b8a21b952f7be3af9550",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 3,
        "old": "import { motion, useReducedMotion, type Variants } from \"framer-motion\";\n",
        "new": "import { motion, type Variants } from \"framer-motion\";\n"
      },
      {
        "at": 18,
        "old": "            duration: 0.26,\n            ease: \"easeOut\",\n",
        "new": "            ...getFunctionalTransition(\"spatial\"),\n"
      },
      {
        "at": 26,
        "old": "            duration: 0.26,\n            ease: \"easeOut\",\n",
        "new": "            ...getFunctionalTransition(\"spatial\"),\n"
      },
      {
        "at": 33,
        "old": "            duration: 0.22,\n            ease: \"easeInOut\",\n",
        "new": "            ...getFunctionalTransition(\"drawerExit\", false, \"exit\"),\n"
      },
      {
        "at": 41,
        "old": "        filter: \"blur(0px)\",\n        transition: { duration: 0.18, ease: \"easeInOut\" },\n",
        "new": "        filter: \"none\",\n        transition: getFunctionalTransition(\"feedback\", false, \"exit\"),\n"
      },
      {
        "at": 46,
        "old": "        filter: \"blur(2px)\",\n        transition: { duration: 0.18, ease: \"easeInOut\" },\n",
        "new": "        filter: \"none\",\n        transition: getFunctionalTransition(\"feedback\", false, \"exit\"),\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/search/FDSearchPanel.tsx": {
    "before": "fed2b8a693f4566380d516a193b08daca34c08e29f63bef3b97cc922b21fe5d7",
    "after": "fea79f8df4cfd46b27fc303a7186c796534ec721f9c71ec0a463d6649ffa7092",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 2,
        "old": "import { motion, AnimatePresence, useReducedMotion } from \"framer-motion\";\n",
        "new": "import { motion, AnimatePresence } from \"framer-motion\";\n"
      },
      {
        "at": 332,
        "old": "                            transition={{ duration: reducedMotion ? 0 : 0.24, ease: \"easeOut\" }}\n",
        "new": "                            transition={getFunctionalTransition(\"overlay\", reducedMotion)}\n"
      }
    ]
  },
  "packages/fd-ui/src/components/UI/share/FDSharePanel.tsx": {
    "before": "be814a5f86baf867282066de335c27921bf5227c84cf6d1b726e0986bb864ea8",
    "after": "f2d91a29161546b68d97c3e39e780b01c0965e7c0bfce36d53f4ffefd532fa7e",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { getFunctionalTransition, useNexReducedMotion as useReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 2,
        "old": "import { AnimatePresence, motion, useReducedMotion } from \"framer-motion\";\n",
        "new": "import { AnimatePresence, motion } from \"framer-motion\";\n"
      },
      {
        "at": 163,
        "old": "                        transition={{ duration: reducedMotion ? 0 : 0.24, ease: \"easeOut\" }}\n",
        "new": "                        transition={getFunctionalTransition(\"overlay\", reducedMotion)}\n"
      },
      {
        "at": 177,
        "old": "                            animate={{ y: 0, opacity: 1, transition: { duration: reducedMotion ? 0 : 0.24, ease: \"easeOut\" } }}\n                            exit={reducedMotion ? { opacity: 0, transition: { duration: 0 } } : { y: 12, opacity: 0 }}\n",
        "new": "                            animate={{ y: 0, opacity: 1, transition: getFunctionalTransition(\"overlay\", reducedMotion) }}\n                            exit={reducedMotion ? { opacity: 0, transition: { duration: 0 } } : { y: 12, opacity: 0, transition: getFunctionalTransition(\"dismiss\", false, \"exit\") }}\n"
      }
    ]
  },
  "packages/theme-system/src/fdEvolutionPresentation.ts": {
    "before": "291924f931e342147ef60de255aa87cc2b93a0b493e1e3b50c9f0e0535d9108a",
    "after": "bae9117f8ca21a2367443917f0361c76909d48bbff096a4c092e784cedb96e2e",
    "edits": [
      {
        "at": 3,
        "old": "import { getFDEvolutionTokens } from \"./fdEvolutionTokens\";\n",
        "new": "import { getFDEvolutionTokens, getFunctionalMotionSpec } from \"./fdEvolutionTokens\";\n"
      },
      {
        "at": 15,
        "old": "const timing = `${v(\"motion-hover\")} ease`;\n",
        "new": "const timing = `${v(\"motion-hover\")} ${v(\"motion-ease-out\")}`;\n"
      },
      {
        "at": 43,
        "old": "",
        "new": "        \"--nex-fd-motion-spatial\": getFunctionalMotionSpec(\"spatial\").cssDuration,\n        \"--nex-fd-motion-dismiss\": getFunctionalMotionSpec(\"dismiss\").cssDuration,\n        \"--nex-fd-motion-feedback\": getFunctionalMotionSpec(\"feedback\").cssDuration,\n        \"--nex-fd-motion-team\": getFunctionalMotionSpec(\"teamArrival\").cssDuration,\n        \"--nex-fd-motion-pulse\": getFunctionalMotionSpec(\"pulse\").cssDuration,\n        \"--nex-fd-motion-ease-out\": getFunctionalMotionSpec(\"quick\").cssEase,\n        \"--nex-fd-motion-ease-exit\": getFunctionalMotionSpec(\"dismiss\", false, \"exit\").cssEase,\n        \"--nex-fd-motion-ease-navigation\": getFunctionalMotionSpec(\"spatial\", false, \"navigation\").cssEase,\n"
      },
      {
        "at": 73,
        "old": "    \":where(.nex-fd-switch-thumb)\": { transition: `transform ${v(\"motion-hover\")} ease` },\n",
        "new": "    \":where(.nex-fd-switch-thumb)\": { transition: `transform ${v(\"motion-hover\")} ${v(\"motion-ease-out\")}` },\n"
      },
      {
        "at": 111,
        "old": "    \".nex-fd-evo-skeleton-pulse\": { animation: \"nexFdSkeletonPulse 1.8s ease-in-out infinite\" },\n",
        "new": "    \".nex-fd-evo-skeleton-pulse\": { animation: `nexFdSkeletonPulse ${v(\"motion-pulse\")} ease-in-out infinite` },\n"
      },
      {
        "at": 131,
        "old": "",
        "new": "    // Actual surfaces only. Entry-only: close/revoke never waits for animation.\n    \"@keyframes nexFunctionalArrival\": { from: { opacity: .9 }, to: { opacity: 1 } },\n    \"@keyframes nexFunctionalPanelArrival\": { from: { opacity: .9 }, to: { opacity: 1 } },\n    \".nex-motion-panel-arrival\": { animation: `nexFunctionalPanelArrival ${v(\"motion-overlay\")} ${v(\"motion-ease-out\")}` },\n    \".nex-motion-ai-history\": { transition: `padding-left ${v(\"motion-spatial\")} ${v(\"motion-ease-out\")}` },\n    \".nex-motion-content-ready\": { animation: `nexFunctionalArrival ${v(\"motion-feedback\")} ${v(\"motion-ease-out\")}` },\n    \".nex-fd-evo-tab, .nex-op-analytics-tab-active, .nex-op-analytics-tab-idle, .nex-op-workplane-tab-active, .nex-op-workplane-tab-idle\": { transition: `box-shadow ${timing}, background-color ${timing}, color ${timing}` },\n    \".nex-motion-route-loading, .nex-adaptive-breadcrumb strong\": { animation: `nexFunctionalArrival ${v(\"motion-feedback\")} ${v(\"motion-ease-out\")}` },\n"
      },
      {
        "at": 140,
        "old": "",
        "new": "        \":root\": {\n            \"--nex-fd-motion-hover\": \"0ms\", \"--nex-fd-motion-press\": \"0ms\", \"--nex-fd-motion-overlay\": \"0ms\",\n            \"--nex-fd-motion-signature\": \"0ms\", \"--nex-fd-motion-spatial\": \"0ms\", \"--nex-fd-motion-dismiss\": \"0ms\",\n            \"--nex-fd-motion-feedback\": \"0ms\", \"--nex-fd-motion-team\": \"0ms\", \"--nex-fd-motion-pulse\": \"0ms\",\n        },\n        \".nex-motion-ai-history\": { transition: \"none !important\" },\n        \".nex-motion-panel-arrival, .nex-motion-content-ready, .nex-motion-route-loading, .nex-adaptive-breadcrumb strong\": { animation: \"none !important\" },\n        \".nex-fd-evo-tab, .nex-op-analytics-tab-active, .nex-op-analytics-tab-idle, .nex-op-workplane-tab-active, .nex-op-workplane-tab-idle\": { transition: \"none !important\" },\n"
      }
    ]
  },
  "packages/theme-system/src/fdEvolutionTokens.ts": {
    "before": "72c73b51d2366eb314996a3588688e20013d378c00a57f49a10958c862b4847a",
    "after": "20eff00bb8cf09629637650274a69ecfdd3750d2c29a37a5964107dfa59ecec2",
    "edits": [
      {
        "at": 102,
        "old": "",
        "new": "\n/** P07: canonical timing for the actual CSS, Framer and MUI adapters.\n * Existing P05 roles remain stable; these names distinguish intent, not another palette.\n */\nconst functionalDurations = {\n    press: g.motion.press, quick: g.motion.hover, overlay: g.motion.overlay,\n    spatial: g.motion.spatial, signature: g.motion.signature,\n    feedback: 180, dismiss: 200, drawerExit: 220, menuExit: 120,\n    menuTap: 60, teamArrival: 220, pulse: 1800, spin: 1000, reasoningCycle: 8000, windowMode: 500,\n} as const;\nconst functionalCurves = {\n    enter: [.16, 1, .3, 1], exit: [.2, 0, 0, 1], navigation: [.2, .8, .2, 1],\n} as const;\n\nexport function getFunctionalMotionSpec(role: keyof typeof functionalDurations, reduced = false, curve: keyof typeof functionalCurves = \"enter\") {\n    const durationMs = reduced ? 0 : functionalDurations[role];\n    const points = functionalCurves[curve];\n    const ease: [number, number, number, number] = [points[0], points[1], points[2], points[3]];\n    return { durationMs, cssDuration: `${durationMs}ms`, cssEase: `cubic-bezier(${ease.join(\", \")})`, duration: durationMs / 1000, ease };\n}\n\n/** Framer-compatible structural value, without importing an animation library into Theme System. */\nexport function getFunctionalTransition(role: keyof typeof functionalDurations, reduced = false, curve: keyof typeof functionalCurves = \"enter\") {\n    const { duration, ease } = getFunctionalMotionSpec(role, reduced, curve);\n    return { type: \"tween\" as const, duration, ease };\n}\n"
      }
    ]
  },
  "packages/theme-system/src/functionalMotionPreference.ts": {
    "before": null,
    "after": "d30b6b5dd510554344ad65cf564bd43cda399aa3692798d686159215097068aa",
    "edits": [
      {
        "at": 0,
        "old": "",
        "new": "import { useSyncExternalStore } from \"react\";\n\ntype MotionPreferenceStore = {\n    getSnapshot: () => boolean;\n    subscribe: (listener: () => void) => () => void;\n};\nconst MOTION_KEY = Symbol.for(\"@nex/theme-system/motion-preference/v1\");\ntype MotionDocument = Document & { [MOTION_KEY]?: MotionPreferenceStore };\nconst serverSnapshot = () => true;\nconst staticStore: MotionPreferenceStore = { getSnapshot: serverSnapshot, subscribe: () => () => {} };\n\nexport function getMotionPreferenceStore(doc = typeof document === \"undefined\" ? undefined : document): MotionPreferenceStore {\n    if (!doc?.defaultView?.matchMedia) return staticStore;\n    const owner = doc as MotionDocument;\n    if (owner[MOTION_KEY]) return owner[MOTION_KEY]!;\n    const query = doc.defaultView.matchMedia(\"(prefers-reduced-motion: reduce)\");\n    const listeners = new Set<() => void>();\n    const notify = () => { for (const listener of [...listeners]) listener(); };\n    const modern = typeof query.addEventListener === \"function\";\n    const store: MotionPreferenceStore = {\n        getSnapshot: () => query.matches,\n        subscribe: listener => {\n            // Unique wrapper also supports two subscriptions using the same callback.\n            const subscription = () => listener();\n            if (!listeners.size) {\n                if (modern) query.addEventListener(\"change\", notify);\n                else query.addListener(notify);\n            }\n            listeners.add(subscription);\n            return () => {\n                if (!listeners.delete(subscription) || listeners.size) return;\n                if (modern) query.removeEventListener(\"change\", notify);\n                else query.removeListener(notify);\n            };\n        },\n    };\n    owner[MOTION_KEY] = store;\n    return store;\n}\n\n/** Live OS preference; no storage, no provider dependency and no re-mount of consumers. */\nexport function useNexReducedMotion(): boolean {\n    const store = getMotionPreferenceStore();\n    return useSyncExternalStore(store.subscribe, store.getSnapshot, serverSnapshot);\n}\n"
      }
    ]
  },
  "packages/theme-system/src/index.ts": {
    "before": "e99c86677a1424c993bbc83ff68d0910d180128b0cfae731ddb382e9e475bbe2",
    "after": "91f9d5b81fd27b9b13207370ffb755ad94158fd1c76c70479c4513c2b86a6f00",
    "edits": [
      {
        "at": 6,
        "old": "",
        "new": "export { getMotionPreferenceStore, useNexReducedMotion } from \"./functionalMotionPreference\";\n"
      }
    ]
  },
  "packages/ui-feedback/package.json": {
    "before": "98741a0e420126531aa39a13b556feb277e8c198c9a59f5e87ba0e49d5fd6131",
    "after": "0cb09ccf93caa5e6ea8c9bc438c373f9b13f08aca4499a7574b81cd5e69f9342",
    "edits": [
      {
        "at": 19,
        "old": "",
        "new": "    \"dependencies\": {\n        \"@nex/theme-system\": \"*\"\n    },\n"
      }
    ]
  },
  "packages/ui-feedback/src/spinner.tsx": {
    "before": "aa88564467d5a8815364f14fb036b2fe63a501713b858fd2f8b52206afc381d3",
    "after": "47c677e9c99c5b5dab9fcfafb3d7616b11db135159486a9c1113625b51bc787b",
    "edits": [
      {
        "at": 0,
        "old": "import { motion, useReducedMotion } from \"framer-motion\";\n",
        "new": "import { motion } from \"framer-motion\";\nimport { getFunctionalMotionSpec, useNexReducedMotion as useReducedMotion } from \"@nex/theme-system\";\n"
      },
      {
        "at": 23,
        "old": "            duration: reducedMotion ? 0 : 1,\n",
        "new": "            duration: getFunctionalMotionSpec(\"spin\", reducedMotion).duration,\n"
      }
    ]
  }
};
// DS01 P08.1A.3C: exact inverse for the shared FDTextArea static-label correction.
const textAreaLabelContract = {
  "before": "5af0a0aaa35e5febd5edeb831994a17620f88149cc9ed043e60558daff74f02e",
  "after": "fa0d85c3f2651ad49b9cfefc94152e18e0992e1cb1d2853467daff0eeca7d23a",
  "edits": [
    {
      "at": 177,
      "old": "",
      "new": "                    {(label && !animatedLabel) && (\n                        <label\n                            htmlFor={inputId}\n                            className={`pointer-events-none select-none nex-fd-field-muted ${sizeCfg.label}`}\n                        >\n                            {label}\n                        </label>\n                    )}\n\n"
    },
    {
      "at": 213,
      "old": "\n                    {(label && !animatedLabel) && (\n                        <label\n                            htmlFor={inputId}\n                            className={`pointer-events-none select-none nex-fd-field-muted ${sizeCfg.label}`}\n                        >\n                            {label}\n                        </label>\n                    )}\n",
      "new": ""
    }
  ]
};
function undoTextAreaLabel(f, source, strict) {
    if (f !== "packages/fd-ui/src/components/UI/input/FDTextArea.tsx") return source;
    const c = textAreaLabelContract;
    if (!strict && hash(source) !== c.after) return source; // historical input, checked by the next contract
    assert.equal(hash(source), c.after, f + " P08.1A.3C postimage drift");
    const lines = source.match(/[^\n]*\n|[^\n]+$/g) || [];
    for (const edit of [...c.edits].reverse()) {
        const n = edit.new.match(/[^\n]*\n|[^\n]+$/g) || [];
        const o = edit.old.match(/[^\n]*\n|[^\n]+$/g) || [];
        assert.equal(lines.slice(edit.at, edit.at + n.length).join(""), edit.new, f);
        lines.splice(edit.at, n.length, ...o);
    }
    const before = lines.join("");
    assert.equal(hash(before), c.before, f + " P08.1A.3C preimage drift");
    return before;
}
function undoFunctionalMotion(f, source, strict = true) {
    const normalized = source.replace(/\r\n/g, '\n');
    const c = contracts[f];
    if (!strict && c?.before !== null && c && hash(normalized) === c.before) return normalized;
    const s = require('./fluid-notification-contract.cjs').undoFluid(f,undoTextAreaLabel(f,normalized,strict),false);
    if (!c) return s;
    // Some historical chains have already reversed P07; accept only its exact preimage there.
    if (!strict && c.before !== null && hash(s) === c.before) return s;
    assert.equal(hash(s), c.after, f+' P07 postimage drift');
    const lines = s.match(/[^\n]*\n|[^\n]+$/g) || [];
    for (const edit of [...c.edits].reverse()) {
        const n = edit.new.match(/[^\n]*\n|[^\n]+$/g) || [];
        const o = edit.old.match(/[^\n]*\n|[^\n]+$/g) || [];
        assert.equal(lines.slice(edit.at, edit.at+n.length).join(''), edit.new, f+' P07 hunk drift');
        lines.splice(edit.at, n.length, ...o);
    }
    const previous = lines.join('');
    if (c.before === null) assert.equal(previous, '', f); else assert.equal(hash(previous), c.before, f+' P07 preimage drift');
    return previous;
}
module.exports = { contracts, undoFunctionalMotion };
