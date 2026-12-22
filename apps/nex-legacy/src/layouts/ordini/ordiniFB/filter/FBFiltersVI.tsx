import { memo } from "react";
import { fbDays } from "../../fbReadContract";

interface Props {
    data: string[];
    value: string;
    setUTMTarget: (value: string) => void;
    minWidth?: string;
    maxWidth?: string;
    placeholder?: string;
    type?: "Number";
}

function FBFiltersVI({ data, value, setUTMTarget, minWidth = "w-48", maxWidth = "w-full", placeholder = "Seleziona…" }: Props) {
    return (
        <div className={`flex flex-col ${minWidth} ${maxWidth} mx-auto`}>
            <select
                className="border nex-op-finance-field nex-op-field-border rounded px-3 py-1 text-sm cursor-pointer focus:outline-none focus:ring-2 nex-op-finance-focus"
                aria-label={placeholder}
                value={String(fbDays(value))}
                onChange={event => setUTMTarget(String(fbDays(event.target.value)))}
            >
                <option value="">{placeholder}</option>
                {data.map(option => <option key={option} value={option}>{option}</option>)}
            </select>
        </div>
    );
}

export default memo(FBFiltersVI);
