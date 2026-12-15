import React from "react";
import { VERSION } from "VERSION";
export const SideNavFooter = ({ compact }: {compact: boolean}) => <footer className="nex-adaptive-footer" title={`NEX v${VERSION} · Focelda S.p.A`}>{compact ? `v${VERSION}` : `NEX v${VERSION} · Focelda S.p.A`}</footer>;
