import { getFunctionalTransition, useNexReducedMotion } from "@nex/theme-system";
// Context Generali
import React, { useContext } from "react";
import { AIContext, Conversation } from "context/AIContext";

// Animation
import { motion, AnimatePresence } from "framer-motion";

// UI Components
import { FDIconButton } from "@nex/fd-ui";
import { FDButton, type FDColor, type FDButtonVariant as FDVariant } from "@nex/fd-ui";

// Icon imports
import { BiCommentAdd } from "react-icons/bi";
import { IoChatbubblesOutline, IoEllipsisVertical } from "react-icons/io5";
import { BsStars } from "react-icons/bs";
import { useAiRuntime } from "../runtimeContext";

const AddNewConversationIcon = BiCommentAdd as React.FC<{ size?: number }>;
const ChatIcon = IoChatbubblesOutline as React.FC<{ size?: number }>;
const StarIcon = BsStars as React.FC<{ size?: number; className?: string }>;
const Settings = IoEllipsisVertical as React.FC<{ size?: number }>;


// ——————————————————————————————————————————————————————————
// TYPES & INTERFACES
// ——————————————————————————————————————————————————————————
interface SideBarProps {
    open: boolean;
    menuRef: any;
    setIdSelected: React.Dispatch<
        React.SetStateAction<{ from: "pinned" | "history"; value: string } | null>
    >;
    LoadConversation: (conversationId: string) => void;
    resetToHero: () => void;
}

interface TabProps {
    label: string;
    variant?: FDVariant;
    color?: FDColor;
    icon: React.ReactNode;
    classExtra?: string;
    onClick: () => void;
    isActive?: boolean;
};


// ——————————————————————————————————————————————————————————
// SUB COMPONENT
// ——————————————————————————————————————————————————————————
export const Tab: React.FC<TabProps> = ({
    label,
    icon,
    variant = "ghost",
    color = "light",
    classExtra,
    onClick,
    isActive,
}) => {
    return (
        <FDButton
            icon={icon}
            variant={isActive ? "solid" : variant}
            size="small"
            color={isActive ? "neutral" : color}
            onClick={onClick}
            className={`w-full justify-start !py-2 ${classExtra ?? ""}`}
        >
            <span>{label}</span>
        </FDButton>
    );
};


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
const isMepaConversation = (conversation?: Conversation | null): boolean => {
    if (!conversation?.id) return false;
    return (
        conversation.id.startsWith("thread-") ||
        /^MEPA\s*[.\-·]/i.test(String(conversation.title ?? ""))
    );
};

const getMepaThreadId = (tenderId: string) => `thread-${tenderId}`;

const SideBar: React.FC<SideBarProps> = ({
    open,
    menuRef,
    setIdSelected,
    resetToHero,
    LoadConversation,
}) => {
    const reducedMotion = useNexReducedMotion();
    const { aiScope } = useContext(AIContext);
    const { history, conversation, capabilities } = useAiRuntime();

    const visibleHistory = history.filter((item: Conversation) => {
        const isMepa = isMepaConversation(item);
        if (aiScope.kind === "MEPA_TENDER") {
            return item.id === getMepaThreadId(aiScope.tenderId);
        }
        return !isMepa;
    });

    const canManageConversation =
        capabilities.canRenameConversation || capabilities.canDeleteConversation;

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    key="sidebar"
                    initial={reducedMotion ? false : { x: -250, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: reducedMotion ? 0 : -250, opacity: 0, transition: getFunctionalTransition("drawerExit", reducedMotion, "exit") }}
                    transition={getFunctionalTransition("spatial", reducedMotion)}
                    className="absolute z-20 flex h-full w-[280px] flex-col gap-6 border-r nex-op-border nex-op-panel-subtle nex-op-text"
                >
                    {/* Header */}
                    <motion.div
                        className="flex flex-col gap-6 p-4"
                        initial={reducedMotion ? false : { opacity: .9, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={getFunctionalTransition("feedback", reducedMotion)}
                    >
                        <div className="flex gap-2">
                            <StarIcon size={30} className="drop-shadow-glow" />
                            <h1 className="relative text-2xl font-extrabold tracking-wide">
                                NEX AI
                            </h1>
                        </div>

                        {/* Render delle tab aggiuntive */}
                        {capabilities.canCreateConversation && (
                            <Tab
                                label="Nuova Conversazione"
                                icon={<AddNewConversationIcon size={20} />}
                                onClick={resetToHero}
                            />
                        )}
                    </motion.div>

                    {/* Render la lista delle conversazioni History */}
                    <div className="mt-4 flex flex-1 flex-col overflow-hidden">
                        <h2 className="px-4 text-sm font-light">Chat</h2>
                        <div className="flex-1 overflow-auto p-4">
                            <ul className="space-y-2">
                                {visibleHistory.map((conversation_) => {
                                    const isActive = Boolean(
                                        conversation &&
                                        conversation_?.id === conversation?.id,
                                    );

                                    return (
                                        <li
                                            key={conversation_.id}
                                            className={`flex items-center rounded-md ${isActive
                                                ? "nex-op-commercial-selection-bg"
                                                : ""
                                                }`}
                                        >
                                            <Tab
                                                label={
                                                    conversation_?.title
                                                        ? conversation_.title
                                                        : conversation_.messages[0]?.content
                                                            ? conversation_
                                                                .messages[0].content
                                                                .slice(0, 20) +
                                                            (conversation_
                                                                .messages[0].content
                                                                .length > 20
                                                                ? "..."
                                                                : "")
                                                            : "Nuova Conversazione"
                                                }
                                                icon={<ChatIcon size={20} />}
                                                onClick={() =>
                                                    LoadConversation(conversation_.id)
                                                }
                                            />
                                            {canManageConversation && (
                                                <FDIconButton
                                                    variant="text"
                                                    icon={<Settings />}
                                                    rounded="sm"
                                                    className="h-fit nex-op-commercial-important-hover"
                                                    onClick={(e: any) => {
                                                        setIdSelected((curr) =>
                                                            curr?.value ===
                                                                conversation_.id
                                                                ? null
                                                                : {
                                                                    from: "history",
                                                                    value: conversation_.id,
                                                                },
                                                        );
                                                        menuRef.current =
                                                            e.currentTarget;
                                                    }}
                                                />
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default SideBar;
