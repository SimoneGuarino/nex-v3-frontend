import { useContext, useState } from "react";
import { motion } from "framer-motion";
import { v4 as uuidv4 } from "uuid";
import { FDIconButton } from "@nex/fd-ui";
import * as FaIcons from "react-icons/fa";
import { LuAudioLines } from "react-icons/lu";
import { CiMicrophoneOn } from "react-icons/ci";
import { IoCloseSharp, IoStop } from "react-icons/io5";
import { AIContext, Conversation, Message } from "context/AIContext";

const FaPaperPlane = FaIcons.FaPaperPlane as React.FC<{ className?: string }>;
const AudioIcons = LuAudioLines as React.FC<{ className?: string }>;
const MicrophoneIcon = CiMicrophoneOn as React.FC<{ size?: number }>;
const CloseIcon = IoCloseSharp as React.FC<{ size?: number }>;
const IoStopIcon = IoStop as React.FC<{ className?: string }>;

interface PromptInputProps {
    loadStatus: { [key: string]: boolean };
    talkMode: boolean;
    abortController?: React.MutableRefObject<AbortController | null>;
    onSend: ({ input }: { input: string }) => void;
    onAbort?: () => void;
    ChangeLoadStatus: ({ from, bool }: { from: string; bool: boolean }) => void;
    HandleChangeTalkMode?: () => void;
    embedded?: boolean;
}

const PromptInput: React.FC<PromptInputProps> = ({
    loadStatus,
    talkMode,
    abortController,
    onSend,
    onAbort,
    ChangeLoadStatus,
    HandleChangeTalkMode,
    embedded = false,
}) => {
    const { conversation, setConversation, setHistory } = useContext(AIContext);
    const [input, setInput] = useState("");

    const handleSend = () => {
        if (!input.trim() || loadStatus.ai_message) return;
        ChangeLoadStatus({ from: "ai_message", bool: true });
        onSend({ input });
        setInput("");
    };

    const stopMessage = () => {
        if (!loadStatus.ai_message) return;

        if (onAbort) {
            onAbort();
            ChangeLoadStatus({ from: "ai_message", bool: false });
            return;
        }

        if (!conversation || !abortController?.current) return;

        const aiMessage: Message = {
            type: "ai",
            content: "",
            createdAt: Date.now(),
            _id: uuidv4(),
            isError: true,
        };

        abortController.current.abort();
        abortController.current = null;

        setConversation((prev: Conversation | null) => {
            if (!prev) return prev;
            return { ...prev, messages: [...prev.messages, aiMessage] };
        });

        setHistory((prev: Conversation[]) =>
            prev.map((conv) =>
                conversation && conv.id === conversation.id
                    ? { ...conv, messages: [...conv.messages, aiMessage] }
                    : conv,
            ),
        );

        ChangeLoadStatus({ from: "ai_message", bool: false });
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (loadStatus.ai_message) return;
        if (e.key === "Enter") {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className={`${embedded ? "absolute bottom-4 left-0 right-0" : "fixed bottom-4"} flex w-[-webkit-fill-available] flex-col items-center justify-center px-4 text-black sm:px-8 dark:text-white`}
        >
            {!talkMode ? (
                <div className="relative flex w-full max-w-3xl items-center rounded-2xl border border-gray-200 bg-white/10 px-4 py-3 shadow-lg backdrop-blur-md dark:border-neutral-600">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        className="flex-grow bg-transparent py-2 text-sm text-black/80 outline-none placeholder:text-neutral-300/70 sm:text-base dark:text-white"
                        placeholder="Scrivi un messaggio..."
                    />
                    <FDIconButton
                        variant="text"
                        dataTooltipId="general-ai-tooltip"
                        dataTooltipContent="Invia"
                        icon={loadStatus.ai_message ? <IoStopIcon /> : <FaPaperPlane />}
                        onClick={() =>
                            loadStatus.ai_message ? stopMessage() : handleSend()
                        }
                    />
                    <FDIconButton
                        variant="text"
                        dataTooltipId="general-ai-tooltip"
                        dataTooltipContent="[IN SVILUPPO] Parla con l'AI"
                        icon={<AudioIcons />}
                        onClick={HandleChangeTalkMode}
                    />
                </div>
            ) : (
                <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4, duration: 0.6 }}
                    className="flex w-full items-center justify-center gap-2"
                >
                    <FDIconButton
                        size="large"
                        dataTooltipId="general-ai-tooltip"
                        dataTooltipContent="Abilita/Disabilita microfono"
                        icon={<MicrophoneIcon size={30} />}
                        onClick={handleSend}
                    />
                    <FDIconButton
                        size="large"
                        dataTooltipId="general-ai-tooltip"
                        dataTooltipContent="Torna alla chat"
                        icon={<CloseIcon size={30} />}
                        onClick={HandleChangeTalkMode}
                    />
                </motion.div>
            )}

            <span className="mt-2 text-xs text-gray-300 dark:text-gray-400">
                Anche l'AI puo sbagliare, controlla sempre le informazioni fornite.
            </span>
        </motion.div>
    );
};

export default PromptInput;
