import { Divider } from '@mui/material';
import React from 'react';

export const allEmojis = [
    '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇',
    '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚',
    '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔',
    '🤐', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥', '😌',
    '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤧',
    '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '🥳', '😎', '🤓', '🧐',
    '😕', '😟', '🙁', '☹️', '😮', '😯', '😲', '😳', '🥺', '😦',
    '😧', '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞',
    '😓', '😩', '😫', '😤', '😡', '😠', '🤬', '😈', '👿', '💀',
    '☠️', '💩', '🤡', '👹', '👺', '👻', '👽', '👾', '🤖', '😺',
    '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾', '🙈', '🙉',
    '🙊', '🐵', '🐒', '🦍', '🐶', '🐕', '🐩', '🐺', '🦊', '🦝',
    '🐱', '🐈', '🦁', '🐯', '🐅', '🐆', '🐴', '🐎', '🦄', '🦓',
    '🦌', '🐮', '🐂', '🐃', '🐄', '🐷', '🐖', '🐗', '🐽', '🐏',
    '🐑', '🐐', '🐪', '🐫', '🦙', '🦒', '🐘', '🦏', '🦛', '🐭',
    '🐁', '🐀', '🐹', '🐰', '🐇', '🐿️', '🦔', '🦇', '🐻', '🐨',
    '🐼', '🦥', '🦦', '🦨', '🦘', '🦡', '🐾', '🦃', '🐔', '🐓',
    '🐣', '🐤', '🐥', '🐦', '🐧', '🕊️', '🦅', '🦆', '🦢', '🦉',
    '🦩', '🦚', '🦜', '🐸', '🐊', '🐢', '🦎', '🐍', '🐲', '🐉',
    '🦕', '🦖', '🐳', '🐋', '🐬', '🐟', '🐠', '🐡', '🦈', '🐙',
    '🐚', '🦀', '🦐', '🦑', '🦪', '🦋', '🐌', '🐛', '🐜', '🐝',
    '🦟', '🦠', '🐞', '🦗', '🦂', '💐', '🌸', '💮', '🏵️', '🌹',
    '🥀', '🌺', '🌻', '🌼', '🌷', '🌱', '🌲', '🌳', '🌴', '🌵',
    '🌾', '🌿', '☘️', '🍀', '🍁', '🍂', '🍃', '🍄', '🌰', '🦧',
    '🦨', '🦥', '🐁', '🐭', '🐀', '🐹', '🐰', '🐇', '🐿️', '🦔',
    '🦇', '🐻', '🐨', '🐼', '🦥', '🦦', '🦨', '🦘', '🦡', '🐾',
];

export type SimpleEmojiPickerAppearance = 'system' | 'light' | 'dark';

interface SimpleEmojiPickerProps {
    onEmojiClick: (emoji: { emoji: string }) => void;
    appearance?: SimpleEmojiPickerAppearance;
}

export const SimpleEmojiPicker: React.FC<SimpleEmojiPickerProps> = ({ onEmojiClick, appearance = 'system' }) => {
    const borderColor = "var(--nex-color-border)";
    const mutedTextColor = "var(--nex-color-text-muted)";

    const [mostUsedEmojis, setMostUsedEmojis] = React.useState<string[]>([]);

    React.useEffect(() => {
        // Carica le emoji più utilizzate da localStorage (se presenti)
        const storedEmojis = localStorage.getItem('mostUsedEmojis');
        if (storedEmojis) {
            setMostUsedEmojis(JSON.parse(storedEmojis));
        }
    }, []);

    const handleEmojiClick = (emoji: string) => {
        onEmojiClick({ emoji });

        // Aggiorna le emoji più utilizzate
        setMostUsedEmojis((prevEmojis: any) => {
            const updatedEmojis = [emoji, ...prevEmojis.filter((e: any) => e !== emoji)];
            const uniqueEmojis = [...new Set(updatedEmojis)]; // Rimuove i duplicati

            // Limita la lista a 10 emoji
            const limitedEmojis = uniqueEmojis.slice(0, 10);

            // Salva in localStorage
            localStorage.setItem('mostUsedEmojis', JSON.stringify(limitedEmojis));

            return limitedEmojis;
        });
    };

    return (
        <div
            data-emoji-picker-appearance={appearance}
            className={`nex-op-emoji ${appearance === "dark" ? "nex-op-pinned-dark" : appearance === "light" ? "nex-op-pinned-light" : ""}`}
            style={{
                display: 'flex',
                flexWrap: 'wrap',
                maxHeight: '300px',
                overflowY: 'auto',
                padding: '16px',
                borderBottom: `1px solid ${borderColor}`,
            }}
        >
            {mostUsedEmojis.length > 0 && (
                <>
                    <h4 style={{ width: '100%', color: mutedTextColor }}>Emoji più utilizzate</h4>
                    {mostUsedEmojis.map((emoji: any, i: number) => (
                        <button
                            key={emoji + i}
                            type="button"
                            aria-label={`Seleziona emoji ${emoji}`}
                            className="rounded-lg transition nex-op-emoji-action nex-op-focus"
                            style={{ fontSize: '1.5rem', margin: '5px', border: 'none', color: 'inherit', cursor: 'pointer' }}
                            onClick={() => handleEmojiClick(emoji)}
                        >
                            {emoji}
                        </button>
                    ))}
                    <Divider sx={{ width: '100%', backgroundColor: borderColor }} />
                </>
            )}
            <h4 style={{ width: '100%', color: mutedTextColor }}>Tutte le emoji</h4>
            {allEmojis.map((emoji: any, i: number) => (
                <button
                    key={i}
                    type="button"
                    aria-label={`Seleziona emoji ${emoji}`}
                    className="rounded-lg transition nex-op-emoji-action nex-op-focus"
                    style={{ fontSize: '1.5rem', margin: '5px', border: 'none', color: 'inherit', cursor: 'pointer' }}
                    onClick={() => handleEmojiClick(emoji)}
                >
                    {emoji}
                </button>
            ))}
        </div>
    );
};

export default SimpleEmojiPicker;