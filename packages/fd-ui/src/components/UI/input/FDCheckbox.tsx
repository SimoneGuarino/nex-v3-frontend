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
    return <label className={`flex items-start gap-3 rounded-lg border p-3 text-sm transition-colors ${checked?'border-blue-300 bg-blue-50/60 dark:border-blue-800 dark:bg-blue-950/30':'border-transparent hover:bg-slate-50 dark:hover:bg-neutral-800'} ${disabled?'cursor-not-allowed opacity-60':'cursor-pointer'} ${className}`}>
        <input type="checkbox" checked={checked} disabled={disabled} onChange={event=>{if(!disabled)onChange(event.currentTarget.checked); }}
            className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"/>
        <span className="min-w-0 flex-1">{label}</span>
    </label>;
}
