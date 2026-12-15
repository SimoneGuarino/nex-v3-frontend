import { useLayoutEffect } from "react";
import { registerLegacyCommandSource, type CommandRouteNode, type SharedSessionDetails } from "@nex/shared-platform";

type Props = {
    token?: string;
    details?: SharedSessionDetails;
    routes: readonly CommandRouteNode[];
    ready: boolean;
};

export default function LegacyCommandSource({ token, details, routes, ready }: Props) {
    useLayoutEffect(() => {
        if (!ready || !token || !details) return;
        return registerLegacyCommandSource(token, details, routes);
    }, [token, details, routes, ready]);
    return null;
}
