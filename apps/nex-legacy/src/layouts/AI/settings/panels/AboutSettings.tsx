import React from "react";

// Icons
import { BsStars } from "react-icons/bs";

const StarIcon = BsStars as React.FC<{ size?: number, className?: string }>;


// ——————————————————————————————————————————————————————————
// SUB COMPONENT
// ——————————————————————————————————————————————————————————
const InfoCard: React.FC<{
    title?: string;
    description?: string;
    children?: React.ReactNode;
}> = ({ title, description, children }) => {
    return (
        <div className="p-4 nex-op-panel-subtle rounded-lg">
            {title && <p className="font-medium mb-2">{title}</p>}
            {description && <p className="text-sm nex-op-secondary">{description}</p>}
            {children && <div className="mt-2">{children}</div>}
        </div>
    );
};


// ——————————————————————————————————————————————————————————
// MAIN COMPONENT
// ——————————————————————————————————————————————————————————
const AboutSettings: React.FC = () => {
    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h3 className="text-lg font-semibold mb-2">Informazioni</h3>
                <p className="text-sm nex-op-muted">
                    Informazioni sull'applicazione.
                </p>
            </div>

            {/* Contenuto */}
            <div className="space-y-4">
                {/* App Info Card */}
                <InfoCard>
                    <div className="flex items-center gap-3 mb-4">
                        <StarIcon size={32} className="nex-op-profile-evolution-text" />
                        <div>
                            <p className="font-bold text-xl">NEX AI</p>
                            <p className="text-sm nex-op-muted">Versione 1.5.0</p>
                        </div>
                    </div>
                    <p className="text-sm nex-op-secondary">
                        Assistente AI avanzato per l'analisi dati e il supporto alle decisioni aziendali.
                    </p>
                </InfoCard>

                {/* Developer Info */}
                <InfoCard title="Sviluppato da" description="NEX Team | Focelda S.p.A."></InfoCard>

                {/* Support Info */}
                <InfoCard title="Supporto">
                    <a href="mailto:helpdesk@focelda.it" className="text-sm nex-op-info hover:underline">
                        helpdesk@focelda.it
                    </a>
                </InfoCard>
            </div>
        </div>
    );
};

export default AboutSettings;