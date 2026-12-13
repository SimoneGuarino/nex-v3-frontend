import React, { lazy, Suspense } from "react";

// The Workplane chunk is downloaded only when a permitted user opens the Logistica panel.
const WorkplanePage = lazy(() => import("./index"));

export default function WorkplaneRoute() {
    return <Suspense fallback={<div role="status" className="p-6">Caricamento Workplane...</div>}><WorkplanePage /></Suspense>;
}
