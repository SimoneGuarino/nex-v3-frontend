import React from "react";

import { SectionBlock } from "../components/sectionUi";
import type {
    CustomerProfileInternalContent,
    CustomerProfileLinkedCustomerRef,
    CustomerProfileTaxonomyOption,
    CustomerProfileInternalResponse,
} from "./types";
import { canonicalProfileMacroSector, resolveTaxonomyLabel, resolveTaxonomyLabels, marketSelectionValues } from "./utils";
import { ProfileReadOnlyField } from "./ProfileReadOnlyField";
import { PartnershipVerificationBadges } from "./PartnershipVerificationBadges";
import { CUSTOMER_PROFILE_SPECIALIZATION_LABEL } from "./fieldHelp";
import { RegistrationPotentialReadOnly } from "./RegistrationPotentialReadOnly";
import type { CustomerProfileRegistrationPotentialEvaluation } from "./types";
import { selectedBusinessUnitLabels } from "./businessUnits";

type InternalTaxonomyOptions = {
    macroSectors: readonly CustomerProfileTaxonomyOption[];
    microSectors: readonly CustomerProfileTaxonomyOption[];
    specializations: readonly CustomerProfileTaxonomyOption[];
    targetCustomers: readonly CustomerProfileTaxonomyOption[];
    servedMarkets: readonly CustomerProfileTaxonomyOption[];
    productLines: readonly CustomerProfileTaxonomyOption[];
    foceldaFocusBrands: readonly CustomerProfileTaxonomyOption[];
    otherFoceldaBrands: readonly CustomerProfileTaxonomyOption[];
    companyCertifications: readonly CustomerProfileTaxonomyOption[];
    partnerships: readonly CustomerProfileTaxonomyOption[];
    sources: readonly CustomerProfileTaxonomyOption[];
};

function potentialLabel(value: CustomerProfileInternalContent["assessment"]["commercialPotential"]): string | null {
    if (value === "BASSO") return "Basso";
    if (value === "MEDIO") return "Medio";
    if (value === "ALTO") return "Alto";
    if (value === "MOLTO_ALTO") return "Molto alto";
    return null;
}

function linkTypeLabel(value: CustomerProfileInternalContent["links"]["linkType"]): string | null {
    if (value === "SUBENTRO") return "Collegamenti";
    if (value === "GRUPPO") return "Gruppo";
    return null;
}

function linkedCustomerLabel(customer: CustomerProfileLinkedCustomerRef): string {
    const code = customer.code?.trim() || "Senza codice";
    const name = customer.ragioneSociale?.trim() || "Ragione sociale non disponibile";
    return `${code} — ${name}${customer.attivo === false ? " · Inattivo" : ""}`;
}

export const InternalProfileReadOnlyView: React.FC<{
    profile: CustomerProfileInternalContent;
    registrationPotentialEvaluation?: CustomerProfileRegistrationPotentialEvaluation | null;
    registrationPotentialConfirmationStatus?: "PENDING_CONFIRMATION" | "CONFIRMED";
    registrationPotentialSnapshot?: CustomerProfileInternalResponse["registrationPotentialSnapshot"];
    taxonomyOptions: InternalTaxonomyOptions;
    linkedCustomers?: CustomerProfileLinkedCustomerRef[];
    partnershipVerifications?: CustomerProfileInternalResponse["partnershipVerifications"];
}> = ({ profile, registrationPotentialEvaluation, registrationPotentialConfirmationStatus, registrationPotentialSnapshot, taxonomyOptions, linkedCustomers = [], partnershipVerifications = [] }) => (
    <>
        <SectionBlock title="Identità commerciale">
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
                <ProfileReadOnlyField
                    label="Macrosettore"
                    value={resolveTaxonomyLabel(taxonomyOptions.macroSectors, canonicalProfileMacroSector(profile.identity.macroSector))}
                />
                <ProfileReadOnlyField
                    label="Microsettore"
                    value={resolveTaxonomyLabel(taxonomyOptions.microSectors, profile.identity.microSector)}
                />
                <ProfileReadOnlyField
                    className="md:col-span-2"
                    label={CUSTOMER_PROFILE_SPECIALIZATION_LABEL}
                    values={resolveTaxonomyLabels(taxonomyOptions.specializations, profile.identity.specializations)}
                />
            </div>
        </SectionBlock>

        <SectionBlock title="Clientela e mercato">
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
                <ProfileReadOnlyField
                    label="Clientela di riferimento"
                    values={resolveTaxonomyLabels(taxonomyOptions.targetCustomers, marketSelectionValues(profile.market.targetCustomer))}
                />
                <ProfileReadOnlyField
                    label="Mercato servito"
                    values={resolveTaxonomyLabels(taxonomyOptions.servedMarkets, marketSelectionValues(profile.market.servedMarket))}
                />
            </div>
        </SectionBlock>

        <SectionBlock title="Prodotti e brand">
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
                <ProfileReadOnlyField
                    label="Linee prodotto"
                    values={resolveTaxonomyLabels(taxonomyOptions.productLines, profile.products.productLines)}
                />
                <ProfileReadOnlyField
                    label="Brand focus Focelda"
                    values={resolveTaxonomyLabels(taxonomyOptions.foceldaFocusBrands, profile.products.foceldaFocusBrands)}
                />
                <ProfileReadOnlyField
                    label="Brand Trattati"
                    values={resolveTaxonomyLabels(taxonomyOptions.otherFoceldaBrands, profile.products.otherFoceldaBrands)}
                />
                <PartnershipVerificationBadges
                    showLabel
                    values={profile.products.partnerships}
                    options={taxonomyOptions.partnerships}
                    verifications={partnershipVerifications}
                />
                <ProfileReadOnlyField label="Brand non Focelda" values={profile.products.nonFoceldaBrands} />
                <ProfileReadOnlyField label="Certificazioni brand" values={profile.products.certifications} />
                <ProfileReadOnlyField
                    label="Certificazioni"
                    values={resolveTaxonomyLabels(taxonomyOptions.companyCertifications, profile.products.companyCertifications ?? [])}
                />
            </div>
        </SectionBlock>

        <SectionBlock title="Business Unit">
            {selectedBusinessUnitLabels(profile.businessUnits).length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {selectedBusinessUnitLabels(profile.businessUnits).map((label) => (
                        <span key={label} className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-200">
                            {label}
                        </span>
                    ))}
                </div>
            )}
        </SectionBlock>

        <SectionBlock title="Dimensione e valutazione">
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
                <ProfileReadOnlyField label="Numero dipendenti" value={profile.size.employeeCount} />
                <ProfileReadOnlyField label="Numero tecnici" value={profile.size.technicianCount} />
                <div className="md:col-span-2">
                    <RegistrationPotentialReadOnly
                        savedLevel={profile.assessment.registrationPotential}
                        snapshot={registrationPotentialSnapshot}
                        evaluation={registrationPotentialEvaluation}
                        confirmationStatus={registrationPotentialConfirmationStatus}
                    />
                </div>
                <ProfileReadOnlyField
                    label="Potenziale commerciale"
                    value={potentialLabel(profile.assessment.commercialPotential)}
                />
                <ProfileReadOnlyField
                    label="Fonte profilazione"
                    value={resolveTaxonomyLabel(taxonomyOptions.sources, profile.source)}
                />
                <ProfileReadOnlyField
                    className="md:col-span-2"
                    label="Nota valutazione"
                    value={profile.assessment.note}
                    multiline
                />
            </div>
        </SectionBlock>

        <SectionBlock title="Collegamenti">
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
                <ProfileReadOnlyField label="Tipo collegamento" value={linkTypeLabel(profile.links.linkType)} />
                <ProfileReadOnlyField
                    label="Clienti collegati"
                    values={(linkedCustomers.length
                        ? linkedCustomers.map(linkedCustomerLabel)
                        : profile.links.linkedCustomerIds
                    )}
                />
            </div>
        </SectionBlock>
    </>
);
