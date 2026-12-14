import React from "react";

export const ProfileReadOnlyField: React.FC<{
    label: string;
    value?: React.ReactNode;
    values?: readonly string[] | null;
    multiline?: boolean;
    className?: string;
}> = ({ label, value, values, multiline = false, className = "" }) => {
    const normalizedValues = (values ?? []).filter((entry) => String(entry ?? "").trim().length > 0);
    const hasScalarValue = value !== null && value !== undefined && String(value).trim().length > 0;
    const empty = normalizedValues.length === 0 && !hasScalarValue;

    return (
        <div className={`min-w-0 ${className}`}>
            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] nex-op-muted">
                {label}
            </p>
            {normalizedValues.length > 0 ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {normalizedValues.map((entry, index) => (
                        <span
                            key={`${entry}-${index}`}
                            className="inline-flex max-w-full items-center rounded-lg border nex-op-border nex-op-panel-surface px-2 py-1 text-[11px] font-medium nex-op-text break-words"
                        >
                            {entry}
                        </span>
                    ))}
                </div>
            ) : (
                <p
                    className={`mt-1.5 text-[12px] leading-5 ${
                        empty
                            ? "italic nex-op-muted"
                            : "font-medium nex-op-text"
                    } ${multiline ? "whitespace-pre-wrap break-words" : "break-words"}`}
                >
                    {empty ? "Non valorizzato" : value}
                </p>
            )}
        </div>
    );
};
