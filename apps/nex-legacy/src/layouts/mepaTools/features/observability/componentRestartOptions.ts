// Keep the allowed roots aligned with the backend componentRestartPolicy.
const supported = new Set<string>(["CANONICAL_FACTS", "OBLIGATIONS", "TIMELINE", "PRODUCT_EXTRACTION", "PRODUCT_MATCHING", "AGENT_OUTPUTS", "DEEP_DIVE_ASSESSMENT", "ADMIN_DOSSIER", "DOSSIER", "GO_NO_GO"]);
type RestartOption = { component: string; status: string; priority: number };
export function getRestartOptions<T extends RestartOption>(components: readonly T[]): T[] {
    return components.filter(c => supported.has(c.component)).sort((a,b) => a.priority-b.priority);
}
export function defaultRestartComponent(options: readonly RestartOption[]): string {
    return options.find(c => c.status === "FAILED")?.component ?? options.find(c => c.component === "TIMELINE")?.component ?? options[0]?.component ?? "";
}
