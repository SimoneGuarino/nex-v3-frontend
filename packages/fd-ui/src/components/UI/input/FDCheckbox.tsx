import React from 'react';

/** Controlled, keyboard-accessible checkbox using the FD neutral/primary tokens. */
export interface FDCheckboxProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label: React.ReactNode;
    disabled?: boolean;
    className?: string;
}

export default function FDCheckbox({checked,onChange,label,disabled=false,className=''}:FDCheckboxProps){
    return <label data-checked={checked} data-disabled={disabled} className={`nex-fd-checkbox flex items-start gap-3 rounded-lg border p-3 text-sm transition-colors ${disabled?'cursor-not-allowed':'cursor-pointer'} ${className}`}>
        <input type="checkbox" checked={checked} disabled={disabled} onChange={event=>{if(!disabled)onChange(event.currentTarget.checked); }}
            className="mt-0.5 h-4 w-4 shrink-0 nex-fd-checkbox-input"/>
        <span className="min-w-0 flex-1">{label}</span>
    </label>;
}
