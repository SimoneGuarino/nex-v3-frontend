import { childrenOf, kindOf, visible, type NavigationNode } from "./navigationModel";

// Only the live, authorized navigation tree can expose the existing entry.
export function canLaunchAccessBuilder(routes: NavigationNode[]): boolean {
    return routes.some(node => visible(node) && (
        (kindOf(node) === "visible" && node.key === "user_management" && !!node.route && node.route.startsWith("/")) ||
        (kindOf(node) === "nested" && canLaunchAccessBuilder(childrenOf(node)))
    ));
}
