import { Divider } from '@mui/material';
import { useNexTheme } from '@nex/theme-system';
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
    const { preferences } = useNexTheme();
    const darkMode = preferences.mode === "dark";
    const useDarkAppearance = appearance === 'dark' || (appearance === 'system' && darkMode);
    const borderColor = useDarkAppearance ? '#2a2a2a' : '#e7e7e7';
    const textColor = useDarkAppearance ? '#f5f5f5' : 'inherit';
    const mutedTextColor = useDarkAppearance ? '#a3a3a3' : 'inherit';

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
            style={{
                display: 'flex',
                flexWrap: 'wrap',
                maxHeight: '300px',
                overflowY: 'auto',
                padding: '16px',
                color: textColor,
                backgroundColor: useDarkAppearance ? '#111111' : 'transparent',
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
                            className={`rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${useDarkAppearance ? "hover:bg-white/10" : "hover:bg-black/5"}`}
                            style={{ fontSize: '1.5rem', margin: '5px', border: 'none', background: 'none', color: 'inherit', cursor: 'pointer' }}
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
                    className={`rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${useDarkAppearance ? "hover:bg-white/10" : "hover:bg-black/5"}`}
                    style={{ fontSize: '1.5rem', margin: '5px', border: 'none', background: 'none', color: 'inherit', cursor: 'pointer' }}
                    onClick={() => handleEmojiClick(emoji)}
                >
                    {emoji}
                </button>
            ))}
        </div>
    );
};

export default SimpleEmojiPicker;