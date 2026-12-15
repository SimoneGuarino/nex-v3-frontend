import { useLayoutEffect } from "react";
import { registerContextCommands, type ContextCommand, type SharedSessionDetails } from "@nex/shared-platform";

// Register only a real mounted page; callers supply the same predicates as their visible controls.
export function useContextCommands(owner: string, path: string, token: string | undefined, details: SharedSessionDetails | undefined, commands: readonly ContextCommand[]) {
    useLayoutEffect(() => {
        if (!token || !details || !commands.length) return;
        return registerContextCommands(owner, path, token, details, commands);
    }, [owner, path, token, details, commands]);
}
