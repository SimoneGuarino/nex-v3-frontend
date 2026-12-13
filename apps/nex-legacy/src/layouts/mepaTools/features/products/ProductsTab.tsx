import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import {
  FiAlertTriangle as FiAlertTriangleRaw,
  FiArrowRight as FiArrowRightRaw,
  FiCheck as FiCheckRaw,
  FiCheckCircle as FiCheckCircleRaw,
  FiChevronRight as FiChevronRightRaw,
  FiCpu as FiCpuRaw,
  FiFileText as FiFileTextRaw,
  FiHelpCircle as FiHelpCircleRaw,
  FiLayers as FiLayersRaw,
  FiPackage as FiPackageRaw,
  FiPlus as FiPlusRaw,
  FiSearch as FiSearchRaw,
  FiStar as FiStarRaw,
  FiTarget as FiTargetRaw,
  FiTrash2 as FiTrash2Raw,
  FiX as FiXRaw,
} from "react-icons/fi";
import { MdVerifiedUser as MdVerifiedUserRaw } from "react-icons/md";
import { BsPinAngle as BsPinAngleRaw, BsPinAngleFill as BsPinAngleFillRaw } from "react-icons/bs";
import { FDInput } from "@nex/fd-ui";
import { FDBackdrop } from "@nex/fd-ui";
import { SidePanelShell } from "@nex/fd-ui";
import {
  SectionActionButton,
  SectionBlock,
  SectionContainer,
  SectionHeader,
  SectionKeyValue,
  SectionPill,
} from "components/UI/panels/customersPanel/components/sectionUi";
import { ProductDetailsReporting } from "examples/productDetails/ProductDetailsReporting";
import { enqueueSnackbar } from "components/MessageBox";
import { Panel } from "../../components/shared/Panel";
import { EmptyState } from "../../components/shared/EmptyState";
import { getMepaEvidence } from "../../fetchData/mepaAi";
import { EvidenceViewerContent } from "../../components/evidence/EvidenceViewer";
import { FDBox } from "@nex/fd-ui";
import type {
  MepaAiProductCandidate,
  MepaEvidenceDetail,
  MepaProductAgentsPipelineResult,
  MepaProductMatchingBatchResult,
  MepaProductSearchResponseData,
  MepaQuotationLink,
  MepaQuotationLinkInput,
  MepaTenderQuotationBridge,
} from "../../types";
import { scorePct, singleSelectValue } from "../../utils/formatters";
import { dismissibleMepaSnackbarOptions } from "../../utils/snackbar";
import { providerLabel } from "../../utils/status";
import type { ExtractedItemView, ManualProductSelectionDraft } from "./products.types";
import {
  filterProductReviewItems,
  getLinkedTechnicalRequirementPreviews,
  getProductReviewItems,
  getProductLots,
  getProductReviewStats,
} from "./products.selectors";
import {
  confidenceLabel,
  extractedItemId,
  extractedItemTitle,
  formatProductAttributeValue,
  getItemBestMatches,
  getItemEvidenceRefs,
  getItemSelectedProduct,
  getItemSelectedProducts,
  getItemSubstitutes,
  getItemDocumentSection,
  getItemStructuredTechnicalRequirementCount,
  getItemStructuredTechnicalRequirementPreviews,
  getItemTenderScope,
  getTopProductCandidate,
  humanizeProductAttributeKey,
  isServiceOrSolutionRequirementRow,
  orderedProductAttributes,
  productCandidateMetaText,
  productCandidatePrimaryText,
  productCandidateProductDetailsId,
  productCandidateRef,
  productCheckNotes,
  productMatchBucket,
  productMatchBucketClass,
  productMatchBucketLabel,
  productProposalClass,
  productProposalLabel,
  productRecommendationLabel,
  productOperationalStatus,
  quotationUsabilityLabel,
  topConfidenceNote,
} from "./products.utils";
import { FDIconButton } from "@nex/fd-ui";
import { FDButton } from "@nex/fd-ui";
import { ProductReviewFiltersMenu } from "./ProductReviewFiltersMenu";

const FiAlertTriangle = FiAlertTriangleRaw as React.FC<{ className?: string }>;
const FiArrowRight = FiArrowRightRaw as React.FC<{ className?: string }>;
const FiCheck = FiCheckRaw as React.FC<{ className?: string }>;
const FiCheckCircle = FiCheckCircleRaw as React.FC<{ className?: string }>;
const FiChevronRight = FiChevronRightRaw as React.FC<{ className?: string }>;
const FiCpu = FiCpuRaw as React.FC<{ className?: string }>;
const FiFileText = FiFileTextRaw as React.FC<{ className?: string }>;
const FiHelpCircle = FiHelpCircleRaw as React.FC<{ className?: string }>;
const FiLayers = FiLayersRaw as React.FC<{ className?: string }>;
const FiPackage = FiPackageRaw as React.FC<{ className?: string }>;
const FiPlus = FiPlusRaw as React.FC<{ className?: string }>;
const FiSearch = FiSearchRaw as React.FC<{ className?: string }>;
const FiStar = FiStarRaw as React.FC<{ className?: string }>;
const FiTarget = FiTargetRaw as React.FC<{ className?: string }>;
const FiTrash2 = FiTrash2Raw as React.FC<{ className?: string }>;
const FiX = FiXRaw as React.FC<{ className?: string }>;
const MdVerifiedUser = MdVerifiedUserRaw as React.FC<{ className?: string }>;
const BsPinAngle = BsPinAngleRaw as React.FC<{ className?: string }>;
const BsPinAngleFill = BsPinAngleFillRaw as React.FC<{ className?: string }>;

/**
 * ProductsTab is the operational review surface for tender product rows.
 *
 * Architectural notes:
 * - All business/read-model data is owned by useMepaProductsController and arrives via props.
 * - This file owns only local UI state: filters, selected row, side panels and lightweight editor state.
 * - Expensive list derivations are memoized and search is deferred so large tenders do not block typing.
 * - The list is progressively rendered because real tenders may grow far beyond the current 60/100 rows.
 */

/**
 * Small KPI tile used at the top of the product review board.
 * It is intentionally stateless and pure: values are already derived before render, keeping this
 * component cheap enough to reuse for mobile/tablet/desktop grids without extra memoization needs.
 */
function ProductReviewKpi({
  label,
  value,
  tone = "slate",
  note,
}: {
  label: string;
  value: string;
  tone?: "slate" | "emerald" | "amber" | "red" | "blue" | "violet";
  note?: string;
}) {
  const toneClass: Record<string, string> = {
    slate:
      "border-slate-200/80 bg-white text-slate-950 dark:border-white/10 dark:bg-neutral-950 dark:text-neutral-50",
    emerald:
      "border-emerald-200/80 bg-emerald-50 text-emerald-950 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-100",
    amber:
      "border-amber-200/80 bg-amber-50 text-amber-950 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-100",
    red: "border-rose-200/80 bg-rose-50 text-rose-950 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-100",
    blue: "border-blue-200/80 bg-blue-50 text-blue-950 dark:border-blue-500/25 dark:bg-blue-500/10 dark:text-blue-100",
    violet:
      "border-violet-200/80 bg-violet-50 text-violet-950 dark:border-violet-500/25 dark:bg-violet-500/10 dark:text-violet-100",
  };
  const accentClass: Record<string, string> = {
    slate: "bg-slate-400 dark:bg-neutral-500",
    emerald: "bg-emerald-500",
    amber: "bg-amber-500",
    red: "bg-rose-500",
    blue: "bg-blue-500",
    violet: "bg-violet-500",
  };
  return (
    <div
      className={`relative overflow-hidden rounded-[22px] border px-4 py-3 shadow-sm transition-colors ${toneClass[tone]}`}
    >
      <div className={`absolute inset-y-4 left-0 w-1 rounded-r-full ${accentClass[tone]}`} />
      <div className="pl-2">
        <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-neutral-400">
          {label}
        </p>
        <div className="mt-2 flex items-end gap-2">
          <p className="text-[26px] font-black leading-none tracking-tight">{value}</p>
          {note ? (
            <span className="mb-0.5 rounded-full border border-black/5 bg-white/80 px-2 py-0.5 text-[10px] font-black text-slate-500 dark:border-white/10 dark:bg-white/10 dark:text-neutral-300">
              {note}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

const PRODUCT_ROWS_INITIAL_LIMIT = 80;
const PRODUCT_ROWS_INCREMENT = 80;

/**
 * Maps a product extraction row to its visual state.
 *
 * This isolates UI semantics from JSX so adding future buckets (for example
 * "supplier suggested", "manual override", "requires certificate") does not
 * spread conditional color/icon logic across the row component.
 */
function productRowVisualState(item: ExtractedItemView) {
  const bucket = productMatchBucket(item);
  const status = String(item.validationStatus ?? "PENDING_REVIEW").toUpperCase();
  // Una riga corretta manualmente è già stata revisionata quanto una riga validata:
  // entrambe possono quindi proseguire verso la quotazione senza ulteriori blocchi.
  const isReviewed = status === "VALIDATED" || status === "CORRECTED";
  if (isServiceOrSolutionRequirementRow(item) && !isReviewed) {
    return {
      icon: <FiLayers className="text-white" />,
      wrap: "bg-violet-600",
      border: "border-violet-200 bg-violet-50/40 dark:border-violet-500/30 dark:bg-violet-500/10",
      title: "Servizio/soluzione da validare",
      subtitle:
        "La riga non è un prodotto catalogo: richiede verifica tecnica, economica e operativa.",
    };
  }
  if (isReviewed) {
    return {
      icon: <MdVerifiedUser className="text-white" />,
      wrap: "bg-blue-600",
      border: "border-blue-200 bg-blue-50/50 dark:border-blue-500/30 dark:bg-blue-500/10",
      title: status === "CORRECTED" ? "Già corretta" : "Già validata",
      subtitle:
        status === "CORRECTED"
          ? "La riga è stata corretta e revisionata per la quotazione."
          : "La riga è stata già confermata per la quotazione.",
    };
  }
  if (bucket === "READY") {
    return {
      icon: <FiCheckCircle className="text-white" />,
      wrap: "bg-emerald-600",
      border:
        "border-emerald-200 bg-emerald-50/40 dark:border-emerald-500/30 dark:bg-emerald-500/10",
      title: "Prodotto consigliato trovato",
      subtitle: "Esiste una proposta catalogo utilizzabile per la futura quotazione.",
    };
  }
  if (bucket === "BUYER_REVIEW") {
    return {
      icon: <FiAlertTriangle className="text-white" />,
      wrap: "bg-amber-500",
      border: "border-amber-200 bg-amber-50/40 dark:border-amber-500/30 dark:bg-amber-500/10",
      title: "Associazione proposta",
      subtitle:
        "Il sistema ha trovato un candidato catalogo, ma con confidenza o compatibilità da confermare.",
    };
  }
  return {
    icon: <FiX className="text-white" />,
    wrap: "bg-rose-500",
    border: "border-rose-200 bg-rose-50/40 dark:border-rose-500/30 dark:bg-rose-500/10",
    title: "Nessun prodotto trovato",
    subtitle: "Serve ricerca manuale o una correzione della riga estratta.",
  };
}

function solutionItemAttributes(item: ExtractedItemView): Record<string, any> {
  const attrs = item.match?.technicalAttributes;
  return attrs && typeof attrs === "object" ? (attrs as Record<string, any>) : {};
}

function solutionItemType(item: ExtractedItemView): string {
  return String(solutionItemAttributes(item).itemType ?? "").toUpperCase();
}

function isSolutionBundleParentRow(item: ExtractedItemView): boolean {
  const attrs = solutionItemAttributes(item);
  const type = solutionItemType(item);
  return type === "COMPOSITE_SOLUTION_BUNDLE" || type === "SERVICE_OR_SOLUTION_PARENT" || attrs.serviceSolutionParent === true;
}

function isCatalogComponentRow(item: ExtractedItemView): boolean {
  return solutionItemType(item) === "CATALOG_COMPONENT";
}

function isCompositeBundleParentRow(item: ExtractedItemView): boolean {
  const attrs = solutionItemAttributes(item);
  const type = solutionItemType(item);
  const decision = String(attrs.bundleDecision ?? "").toUpperCase();
  return type === "COMPOSITE_SOLUTION_BUNDLE" || decision === "COMPOSITE_SOLUTION_BUNDLE" || attrs.isCompositeBundle === true;
}

function isManualComponentRow(item: ExtractedItemView): boolean {
  return solutionItemType(item) === "MANUAL_COMPONENT";
}

function isBundleAwareRow(item: ExtractedItemView): boolean {
  return isSolutionBundleParentRow(item) || isCatalogComponentRow(item) || isManualComponentRow(item);
}

function solutionParentLabel(item: ExtractedItemView): string | null {
  const attrs = solutionItemAttributes(item);
  const parent = String(attrs.parentDescription ?? attrs.sourceText ?? "").trim();
  return parent && parent !== extractedItemTitle(item) ? parent : null;
}


function normalizeBundleKeyPart(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

function solutionBundleKey(item: ExtractedItemView): string | null {
  if (!isBundleAwareRow(item)) return null;
  const attrs = solutionItemAttributes(item);
  const explicitKey = String(
    attrs.bundleId ?? attrs.parentBundleId ?? attrs.parentBundleKey ?? attrs.bundleKey ?? ""
  ).trim();
  if (explicitKey) return explicitKey;
  const parentLabel = solutionParentLabel(item);
  const fallback = parentLabel || (isSolutionBundleParentRow(item) ? extractedItemTitle(item) : "");
  const normalized = normalizeBundleKeyPart(fallback);
  return normalized ? `bundle:${normalized}` : null;
}

function compactQuantityLabel(item: ExtractedItemView): string {
  return item.quantity != null
    ? `${item.quantity} ${String(item.unit ?? "PZ").toUpperCase()}`
    : "Q.tà n.d.";
}

type ProductReviewBundleGroup = {
  key: string;
  parent: ExtractedItemView | null;
  children: ExtractedItemView[];
  catalogChildren: ExtractedItemView[];
  manualChildren: ExtractedItemView[];
  allItems: ExtractedItemView[];
};

type ProductReviewListEntry =
  | { kind: "bundle"; key: string; rowId: string; group: ProductReviewBundleGroup }
  | { kind: "item"; key: string; rowId: string; item: ExtractedItemView };

function buildBundleGroups(items: ExtractedItemView[]): Map<string, ProductReviewBundleGroup> {
  const groups = new Map<string, ProductReviewBundleGroup>();
  getProductReviewItems(items).forEach((item) => {
    const key = solutionBundleKey(item);
    if (!key) return;
    const current = groups.get(key) ?? {
      key,
      parent: null,
      children: [],
      catalogChildren: [],
      manualChildren: [],
      allItems: [],
    };
    current.allItems.push(item);
    if (isSolutionBundleParentRow(item)) current.parent = current.parent ?? item;
    if (isCatalogComponentRow(item) || isManualComponentRow(item)) {
      current.children.push(item);
      if (isCatalogComponentRow(item)) current.catalogChildren.push(item);
      else current.manualChildren.push(item);
    }
    groups.set(key, current);
  });
  return groups;
}

function buildProductReviewListEntries(
  allItems: ExtractedItemView[],
  filteredItems: ExtractedItemView[]
): ProductReviewListEntry[] {
  const bundleGroups = buildBundleGroups(allItems);
  const entries: ProductReviewListEntry[] = [];
  const addedBundleKeys = new Set<string>();

  filteredItems.forEach((item, index) => {
    const bundleKey = solutionBundleKey(item);
    const group = bundleKey ? bundleGroups.get(bundleKey) : null;
    const parentIsComposite = group?.parent ? isCompositeBundleParentRow(group.parent) : false;
    const distinctChildren = group
      ? group.children.filter((child) => normalizeBundleKeyPart(extractedItemTitle(child)) !== normalizeBundleKeyPart(bundleGroupTitle(group)))
      : [];
    const shouldRenderAsBundle = Boolean(group && parentIsComposite && distinctChildren.length >= 2);
    if (bundleKey && group && shouldRenderAsBundle) {
      if (addedBundleKeys.has(bundleKey)) return;
      addedBundleKeys.add(bundleKey);
      entries.push({ kind: "bundle", key: bundleKey, rowId: `bundle:${bundleKey}`, group });
      return;
    }
    if (group && !shouldRenderAsBundle && (isCatalogComponentRow(item) || isManualComponentRow(item)) && group.parent) {
      return;
    }
    entries.push({ kind: "item", key: extractedItemId(item, index), rowId: extractedItemId(item, index), item });
  });

  return entries;
}

function bundleGroupTitle(group: ProductReviewBundleGroup): string {
  return group.parent ? extractedItemTitle(group.parent) : solutionParentLabel(group.children[0]) ?? "Soluzione composta";
}

function bundleGroupQuantity(group: ProductReviewBundleGroup): string {
  const source = group.parent ?? group.children.find((item) => item.quantity != null) ?? group.children[0];
  return source ? compactQuantityLabel(source) : "Q.tà n.d.";
}

function selectedRowsFromEntry(entry: ProductReviewListEntry): Array<{ rowId: string; item: ExtractedItemView }> {
  if (entry.kind === "item") return [{ rowId: entry.rowId, item: entry.item }];
  const rows: Array<{ rowId: string; item: ExtractedItemView }> = [];
  if (entry.group.parent) rows.push({ rowId: `${entry.rowId}:parent`, item: entry.group.parent });
  entry.group.children.forEach((child, index) => {
    rows.push({ rowId: `${entry.rowId}:child:${extractedItemId(child)}`, item: child });
  });
  if (!rows.length && entry.group.allItems[0]) rows.push({ rowId: `${entry.rowId}:fallback`, item: entry.group.allItems[0] });
  return rows;
}

/**
 * Row card for the extracted product list.
 *
 * React.memo is important here: each row contains several derived labels, badges and candidate data.
 * Without memoization, any keystroke in filters/search would re-render every visible row even when
 * the item itself is unchanged. Keep props primitive/stable where possible.
 */
const ProductReviewRow = React.memo(function ProductReviewRow({ item, rowId, selected, requiresQuotationLink, onSelect }: { item: ExtractedItemView; rowId: string; selected: boolean; requiresQuotationLink: boolean; onSelect: (rowId: string) => void }) {
  const title = extractedItemTitle(item);
  const lot = String(item.match?.lot ?? item.match?.groupName ?? "n.d.").trim() || "n.d.";
  const brand = String(item.match?.technicalAttributes?.brand ?? item.match?.brand ?? "n.d.").trim() || "n.d.";
  const model = String(item.match?.technicalAttributes?.model ?? item.match?.model ?? "n.d.").trim() || "n.d.";
  const quantity = item.quantity != null ? `${item.quantity} ${String(item.unit ?? "PZ").toUpperCase()}` : "Q.tà n.d.";
  const candidate = getTopProductCandidate(item);
  const state = productRowVisualState(item);
  const status = String(item.validationStatus ?? "PENDING_REVIEW").toUpperCase();
  const isValidated = status === "VALIDATED";
  const isServiceRow = isServiceOrSolutionRequirementRow(item);
  const isCatalogComponent = isCatalogComponentRow(item);
  const isManualComponent = isManualComponentRow(item);
  const isBundleParent = isCompositeBundleParentRow(item);
  const parentLabel = solutionParentLabel(item);
  const linkedRequirementCount = getItemStructuredTechnicalRequirementCount(item);
  const sideMetaLabel = isCatalogComponent
    ? "Componente"
    : isServiceRow && item.quantity != null
      ? "Quantità / UM"
      : isServiceRow
        ? "Catalogo"
        : "Quantità / UM";
  const sideMetaValue = isCatalogComponent
    ? "catalogo"
    : isServiceRow && item.quantity != null
      ? quantity
      : isServiceRow
        ? "n/a"
        : quantity;

  /**
   * Il badge principale deve descrivere se la riga è già stata lavorata per
   * la futura quotazione, anche quando non serve aprire "Correggi".
   */
  const operationalStatus = productOperationalStatus(item, {
    // Il bridge MEPA non salva piu richieste descrittive locali:
    // qui il badge operativo fotografa solo lo stato prodotto della riga.
    hasSavedDescriptiveRequest: false,
  });
  return (
    <button
      type="button"
      onClick={() => onSelect(rowId)}
      className={`w-full rounded-[24px] border p-4 text-left transition-all duration-150 ${selected ? "border-blue-300 bg-blue-50/70 shadow-sm dark:border-blue-400/50 dark:bg-blue-500/10" : `border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm dark:border-white/10 dark:bg-neutral-950 dark:hover:border-white/20 dark:hover:bg-neutral-900/80`} ${state.border}`}
    >
      <div className="flex gap-4">
        <div className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${state.wrap}`}>
          {state.icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${operationalStatus.className}`}>{operationalStatus.label}</span>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${productProposalClass(item)}`}>{productProposalLabel(item)}</span>
                {isBundleParent ? (
                  <span className="rounded-full bg-violet-100 px-2.5 py-1 text-[11px] font-black text-violet-700 ring-1 ring-violet-200 dark:bg-violet-500/15 dark:text-violet-200 dark:ring-violet-500/20">
                    Soluzione composta
                  </span>
                ) : isCatalogComponent ? (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-black text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-500/20">
                    Componente catalogabile
                  </span>
                ) : isManualComponent ? (
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-black text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-500/20">
                    Componente manuale
                  </span>
                ) : null}
                <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200">Lotto {lot}</span>
                {requiresQuotationLink ? <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:ring-amber-800/50">Da collegare</span> : null}
              </div>
              <p className="line-clamp-2 text-[15px] font-bold leading-6 text-slate-900 dark:text-neutral-50">{title}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-neutral-400">
                {isServiceRow ? (
                  <>
                    <span>Tipo: {isBundleParent ? "Soluzione composta" : "Servizio / soluzione"}</span>
                    <span>{item.quantity != null ? `Quantità: ${quantity}` : "Quantità n.d."}</span>
                    <span>{linkedRequirementCount ? `${linkedRequirementCount} requisiti collegati` : "Catalogo: n/a"}</span>
                  </>
                ) : isCatalogComponent ? (
                  <>
                    <span>Tipo: componente catalogabile</span>
                    <span>{quantity}</span>
                    {parentLabel ? <span className="max-w-[420px] truncate">Bundle: {parentLabel}</span> : null}
                  </>
                ) : (
                  <>
                    <span>{brand === "n.d." ? "Brand n.d." : brand}</span>
                    <span>{model === "n.d." ? "Modello n.d." : model}</span>
                    <span>{quantity}</span>
                  </>
                )}
                <span>{brand === "n.d." ? "Brand n.d." : brand}</span>
                <span>{model === "n.d." ? "Modello n.d." : model}</span>
                <span>{quantity}</span>
              </div>
            </div>
            <div className="shrink-0 rounded-2xl bg-slate-50 px-3 py-2 text-right ring-1 ring-slate-200 dark:bg-neutral-900 dark:ring-white/10">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400 dark:text-neutral-500">Quantità / UM</p>
              <p className="mt-1 text-sm font-bold text-slate-800 dark:text-neutral-100">{quantity}</p>
            </div>
          </div>

          <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div
              className={`rounded-2xl border px-3 py-2 ${candidate ? "border-emerald-100 bg-emerald-50/70 dark:border-emerald-500/25 dark:bg-emerald-500/10" : "border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-neutral-900/70"}`}
            >
              {candidate ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-900 dark:text-neutral-50">
                      {productCandidatePrimaryText(candidate)}
                    </p>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200 dark:bg-white/10 dark:text-neutral-300 dark:ring-white/10">
                      {topConfidenceNote(item)}
                    </span>
                    {isValidated ? (
                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                        Utilizzato
                      </span>
                    ) : (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${productMatchBucketClass(item)}`}
                      >
                        {productMatchBucketLabel(item)}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">
                    {productCandidateMetaText(candidate)}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-600 dark:text-neutral-300">
                    {state.subtitle}
                  </p>
                </>
              ) : isServiceRow ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-black text-violet-700 dark:bg-violet-500/15 dark:text-violet-200">
                      Catalogo n/a
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200 dark:bg-white/10 dark:text-neutral-300 dark:ring-white/10">
                      Validazione tecnica/commerciale
                    </span>
                    {linkedRequirementCount ? (
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 ring-1 ring-blue-100 dark:bg-blue-500/10 dark:text-blue-200 dark:ring-blue-500/20">
                        {linkedRequirementCount} requisiti collegati
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">
                    Matching prodotti saltato: validare perimetro, quantità, requisiti, effort, SLA e
                    quotabilità della soluzione.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-slate-700 dark:text-neutral-100">
                    Nessun match trovato
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">
                    Apri il dettaglio per ricerca manuale o correzione della riga.
                  </p>
                </>
              )}
            </div>
            <div className="flex items-center justify-end">
              <span className="inline-flex items-center rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-200">
                {selected ? "Dettaglio aperto" : "Apri dettaglio"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </button>
  );
});


function BundleComponentChip({ item }: { item: ExtractedItemView }) {
  const candidate = getTopProductCandidate(item);
  const isCatalog = isCatalogComponentRow(item);
  const isManual = isManualComponentRow(item);
  if (candidate) {
    return (
      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-black text-emerald-700 ring-1 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-200 dark:ring-emerald-500/20">
        Match proposto
      </span>
    );
  }
  if (isCatalog) {
    return (
      <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-black text-rose-700 ring-1 ring-rose-100 dark:bg-rose-500/10 dark:text-rose-200 dark:ring-rose-500/20">
        Catalogo da associare
      </span>
    );
  }
  if (isManual) {
    return (
      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-black text-amber-700 ring-1 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-500/20">
        Quotazione manuale
      </span>
    );
  }
  return null;
}

function BundleComponentRow({
  item,
  rowId,
  selected,
  onSelect,
}: {
  item: ExtractedItemView;
  rowId: string;
  selected: boolean;
  onSelect: (rowId: string) => void;
}) {
  const title = extractedItemTitle(item);
  const attrs = solutionItemAttributes(item);
  const componentKind = String(attrs.componentKind ?? attrs.componentRole ?? attrs.requirementKind ?? "").trim();
  const candidate = getTopProductCandidate(item);
  const isCatalog = isCatalogComponentRow(item);
  const isManual = isManualComponentRow(item);
  const iconClass = candidate
    ? "bg-emerald-500"
    : isCatalog
      ? "bg-rose-500"
      : "bg-amber-500";
  const quantity = compactQuantityLabel(item);
  return (
    <button
      type="button"
      onClick={() => onSelect(rowId)}
      className={`group flex w-full items-start gap-3 rounded-2xl border px-3 py-3 text-left transition ${selected
        ? "border-blue-300 bg-blue-50/70 shadow-sm dark:border-blue-400/50 dark:bg-blue-500/10"
        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-neutral-950 dark:hover:border-white/20 dark:hover:bg-neutral-900"
        }`}
    >
      <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${iconClass}`}>
        {candidate ? <FiCheck className="text-white" /> : isCatalog ? <FiSearch className="text-white" /> : <FiLayers className="text-white" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="line-clamp-1 text-sm font-black text-slate-900 dark:text-neutral-50">
            {title}
          </span>
          <BundleComponentChip item={item} />
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-500 dark:text-neutral-400">
          <span>{isCatalog ? "Componente catalogabile" : "Componente manuale"}</span>
          <span>{quantity}</span>
          {componentKind ? <span>{componentKind.replace(/_/g, " ")}</span> : null}
        </span>
        <span className="mt-1 block text-xs text-slate-500 dark:text-neutral-400">
          {candidate
            ? productCandidatePrimaryText(candidate)
            : isCatalog
              ? "Nessun match sicuro: apri il dettaglio per ricerca manuale o correzione componente."
              : "Voce di servizio/effort da validare fuori dal catalogo prodotti."}
        </span>
      </span>
      <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-black text-slate-500 opacity-80 transition group-hover:opacity-100 dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-300">
        Apri
      </span>
    </button>
  );
}

const ProductReviewBundleCard = React.memo(function ProductReviewBundleCard({
  group,
  rowId,
  selectedItemId,
  requiresQuotationLink,
  onSelect,
}: {
  group: ProductReviewBundleGroup;
  rowId: string;
  selectedItemId: string | null;
  /** Segnala che almeno una riga del bundle non è ancora pronta per l'handoff quotazione. */
  requiresQuotationLink: boolean;
  onSelect: (rowId: string) => void;
}) {
  const parent = group.parent;
  const title = bundleGroupTitle(group);
  const quantity = bundleGroupQuantity(group);
  const linkedRequirementCount = parent ? getItemStructuredTechnicalRequirementCount(parent) : 0;
  const parentRowId = parent ? `${rowId}:parent` : null;
  const parentSelected = Boolean(parentRowId && selectedItemId === parentRowId);
  const catalogCount = group.catalogChildren.length;
  const manualCount = group.manualChildren.length;
  const totalChildren = group.children.length;
  const firstEvidence = parent ? getItemEvidenceRefs(parent)?.[0] : null;

  return (
    <div
      className={`overflow-hidden rounded-[28px] border shadow-sm transition ${parentSelected
        ? "border-blue-300 bg-blue-50/40 dark:border-blue-400/50 dark:bg-blue-500/10"
        : "border-violet-200 bg-white dark:border-violet-500/25 dark:bg-neutral-950"
        }`}
    >
      <div className="border-b border-violet-100 bg-gradient-to-r from-violet-50 via-white to-slate-50 p-4 dark:border-violet-500/20 dark:from-violet-500/10 dark:via-neutral-950 dark:to-neutral-950">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <button
            type="button"
            onClick={() => parentRowId && onSelect(parentRowId)}
            className="min-w-0 flex-1 text-left"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-violet-600 px-2.5 py-1 text-[11px] font-black uppercase tracking-[0.12em] text-white">
                Bundle soluzione
              </span>
              <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-black text-violet-700 ring-1 ring-violet-100 dark:bg-white/10 dark:text-violet-200 dark:ring-white/10">
                {totalChildren} componenti
              </span>
              {catalogCount ? (
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-black text-emerald-700 ring-1 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-200 dark:ring-emerald-500/20">
                  {catalogCount} catalogo
                </span>
              ) : null}
              {manualCount ? (
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-black text-amber-700 ring-1 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-500/20">
                  {manualCount} manuali
                </span>
              ) : null}
              {/* Questo badge evita che un bundle sembri "completo" se il bridge segnala ancora righe mancanti. */}
              {requiresQuotationLink ? (
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-black text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:ring-amber-800/50">
                  Da collegare
                </span>
              ) : null}
              {linkedRequirementCount ? (
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-black text-blue-700 ring-1 ring-blue-100 dark:bg-blue-500/10 dark:text-blue-200 dark:ring-blue-500/20">
                  {linkedRequirementCount} requisiti
                </span>
              ) : null}
            </div>
            <h3 className="mt-3 line-clamp-2 text-[16px] font-black leading-6 text-slate-950 dark:text-neutral-50">
              {title}
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-neutral-300">
              Voce contrattuale padre: valida il perimetro complessivo, poi associa a catalogo solo i componenti atomici realmente acquistabili.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-500 dark:text-neutral-400">
              <span>Quantità bundle: {quantity}</span>
              {firstEvidence?.documentTitle || firstEvidence?.documentId ? (
                <span className="max-w-[520px] truncate">Fonte: {String(firstEvidence.documentTitle ?? firstEvidence.documentId)}</span>
              ) : null}
            </div>
          </button>
          <div className="flex shrink-0 flex-col gap-2 rounded-2xl border border-violet-100 bg-white/80 px-4 py-3 text-right dark:border-white/10 dark:bg-neutral-900/80">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">Quantità / UM</p>
            <p className="text-lg font-black text-slate-950 dark:text-neutral-50">{quantity}</p>
            {parent ? (
              <button
                type="button"
                onClick={() => parentRowId && onSelect(parentRowId)}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs font-black text-slate-600 transition hover:border-violet-200 hover:text-violet-700 dark:border-white/10 dark:text-neutral-300 dark:hover:text-violet-200"
              >
                Dettaglio bundle
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.55fr)]">
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-xs font-black uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
              Componenti catalogabili
            </p>
            <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-black text-slate-500 ring-1 ring-slate-200 dark:bg-white/5 dark:text-neutral-300 dark:ring-white/10">
              {catalogCount}
            </span>
          </div>
          <div className="space-y-2">
            {group.catalogChildren.length ? (
              group.catalogChildren.map((child, index) => {
                const childRowId = `${rowId}:child:${extractedItemId(child)}`;
                return (
                  <BundleComponentRow
                    key={childRowId}
                    item={child}
                    rowId={childRowId}
                    selected={selectedItemId === childRowId}
                    onSelect={onSelect}
                  />
                );
              })
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-sm text-slate-500 dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-400">
                Nessun componente catalogabile rilevato in questo bundle.
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-xs font-black uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
              Componenti manuali / servizi
            </p>
            <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-black text-slate-500 ring-1 ring-slate-200 dark:bg-white/5 dark:text-neutral-300 dark:ring-white/10">
              {manualCount}
            </span>
          </div>
          <div className="space-y-2">
            {group.manualChildren.length ? (
              group.manualChildren.map((child, index) => {
                const childRowId = `${rowId}:child:${extractedItemId(child)}`;
                return (
                  <BundleComponentRow
                    key={childRowId}
                    item={child}
                    rowId={childRowId}
                    selected={selectedItemId === childRowId}
                    onSelect={onSelect}
                  />
                );
              })
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-sm text-slate-500 dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-400">
                Nessun componente manuale rilevato in questo bundle.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

/**
 * Side drawer dedicated to manual catalog search.
 *
 * It remains separated from the main review list so the normal review workflow does not mount
 * candidate cards/search metadata until the buyer explicitly opens this tool.
 */
function ManualProductSearchDrawer({
  open,
  productQuery,
  setProductQuery,
  candidates,
  productSearchMeta,
  loading,
  onMatchProducts,
  onClose,
}: {
  open: boolean;
  productQuery: string;
  setProductQuery: (value: string) => void;
  candidates: MepaAiProductCandidate[];
  productSearchMeta: Partial<MepaProductSearchResponseData>;
  loading: string | null;
  onMatchProducts: () => void;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1500] flex justify-end bg-slate-950/30 backdrop-blur-[1px]">
      <aside className="h-full w-full max-w-xl overflow-hidden border-l border-slate-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-neutral-950">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5 dark:border-neutral-800">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">
              Catalogo prodotti
            </p>
            <h3 className="mt-1 text-lg font-semibold">Ricerca manuale / override</h3>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Usala per verifiche puntuali quando l'AI non ha trovato un candidato affidabile.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 dark:border-neutral-800"
          >
            <FiX />
          </button>
        </div>
        <div className="flex h-[calc(100%-88px)] flex-col overflow-hidden p-5">
          <div className="rounded-3xl border border-blue-100 bg-blue-50/70 p-4 dark:border-blue-900/40 dark:bg-blue-950/20">
            <label className="text-xs font-semibold text-blue-800 dark:text-blue-200">
              Ricerca libera nel catalogo
            </label>
            <FDInput
              value={productQuery}
              onChange={(e: any) => setProductQuery(e.target.value)}
              placeholder="Cerca codice, EAN, brand, descrizione..."
              size="md"
              radius="2xl"
              variant="outline"
              color="light"
              fullWidth
              containerClassName="mt-2"
            />
            <button
              onClick={onMatchProducts}
              disabled={loading === "products"}
              className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              <FiCpu /> Cerca prodotti
            </button>
            <p className="mt-2 text-xs text-blue-700/80 dark:text-blue-200/80">
              Provider: {providerLabel(productSearchMeta.retrievalProvider)}
              {productSearchMeta.searchMode ? ` · ${productSearchMeta.searchMode}` : ""}
            </p>
          </div>
          <div className="mt-4 flex-1 overflow-auto pr-1">
            {candidates.length ? (
              candidates.map((candidate) => (
                <div
                  key={`${candidate.source}-${candidate.productId}`}
                  className="mb-2 rounded-2xl border border-slate-100 p-3 text-sm dark:border-neutral-800"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold leading-5">{candidate.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {candidate.brand ?? "—"} · {candidate.manufacturerCode ?? "—"} ·{" "}
                        {candidate.ean ?? "EAN n.d."}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                      {scorePct(candidate.scores.final)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-500">{candidate.rationale}</p>
                </div>
              ))
            ) : (
              <EmptyState text="Nessun candidato caricato." />
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}

type ProductDetailPillTone = "slate" | "emerald" | "amber" | "rose" | "blue" | "sky";

const productDetailPillToneClass: Record<ProductDetailPillTone, string> = {
  slate: "",
  emerald: "",
  amber: "",
  rose: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200",
  blue: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200",
  sky: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200",
};

const productDetailPillToneAlias: Record<ProductDetailPillTone, "neutral" | "ok" | "warn"> = {
  slate: "neutral",
  emerald: "ok",
  amber: "warn",
  rose: "neutral",
  blue: "neutral",
  sky: "neutral",
};

/**
 * Product detail pill aligned to the same micro-interaction language used by CustomersPanel.
 *
 * Why this exists instead of large status banners:
 * - the catalog association is system-driven, therefore status/confidence are metadata;
 * - compact pills keep the drawer scannable on laptop/tablet screens;
 * - using the customer section primitive keeps radius, typography and spacing consistent with NEX.
 */
function ProductDetailPill({
  children,
  tone = "slate",
}: {
  children: React.ReactNode;
  tone?: ProductDetailPillTone;
}) {
  return (
    <SectionPill
      tone={productDetailPillToneAlias[tone]}
      className={productDetailPillToneClass[tone]}
    >
      {children}
    </SectionPill>
  );
}

function CatalogCandidateCard({
  candidate,
  variant,
  selected = false,
  isPrimary = false,
  quantity,
  unit,
  quantityEditable = false,
  onQuantityChange,
  onToggleSelect,
  onRemove,
  onSetPrimary,
  onOpenProductDetails,
}: {
  candidate: any;
  variant: "ai" | "manual" | "result";
  selected?: boolean;
  isPrimary?: boolean;
  quantity?: string;
  unit?: string;
  quantityEditable?: boolean;
  onQuantityChange?: (value: string) => void;
  onToggleSelect?: () => void;
  onRemove?: () => void;
  onSetPrimary?: () => void;
  onOpenProductDetails?: (candidate: any) => void;
}) {
  const [showReasons, setShowReasons] = useState(false);
  const productDetailsId = productCandidateProductDetailsId(candidate);
  const reasons = productCandidateReasonLines(candidate);
  const score = scorePct(Number(candidate?.scores?.final ?? 0));
  const quantityLabel = quantity
    ? `${quantity} ${String(unit ?? "PZ")
      .trim()
      .toUpperCase() || "PZ"
    }`
    : "Q.ta n.d.";
  const thumbnailUrl = productCandidateThumbnailUrl(candidate);

  const frameClass =
    variant === "ai"
      ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/25 dark:bg-emerald-500/10"
      : variant === "manual"
        ? "border-sky-200 bg-sky-50/65 dark:border-sky-500/30 dark:bg-sky-500/10"
        : selected
          ? "border-blue-300 bg-blue-50/70 ring-1 ring-blue-300/60 dark:border-blue-400/40 dark:bg-blue-500/10 dark:ring-blue-400/30"
          : "border-slate-200 bg-white dark:border-white/10 dark:bg-neutral-950";
  const rolePill =
    variant === "ai"
      ? "Prodotto AI"
      : variant === "manual"
        ? "Manuale"
        : selected
          ? "In staging"
          : "Risultato RAG";

  return (
    <div
      className={`group relative overflow-hidden rounded-[24px] border p-4 shadow-sm transition-all duration-200 ${frameClass} ${onToggleSelect ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-md" : ""}`}
      onClick={
        onToggleSelect
          ? () => {
            if (!showReasons) onToggleSelect();
          }
          : undefined
      }
      role={onToggleSelect ? "button" : undefined}
      tabIndex={onToggleSelect ? 0 : undefined}
      onMouseLeave={() => setShowReasons(false)}
      onKeyDown={
        onToggleSelect
          ? (event) => {
            if (showReasons) return;
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onToggleSelect();
            }
          }
          : undefined
      }
    >
      <div className="relative z-30 flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${variant === "ai"
              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
              : variant === "manual"
                ? "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-200"
                : selected
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-200"
                  : "bg-slate-100 text-slate-600 dark:bg-neutral-800 dark:text-neutral-300"
              }`}
          >
            {rolePill}
          </span>
          {isPrimary ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
              <FiStar className="h-3 w-3" />
              Principale
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-black text-slate-700 ring-1 ring-slate-200 dark:bg-neutral-900/80 dark:text-neutral-100 dark:ring-white/10">
            {score}
          </span>
          <button
            type="button"
            onClick={(event) => event.stopPropagation()}
            onMouseEnter={() => setShowReasons(true)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/70 bg-white/90 text-slate-600 shadow-sm transition hover:bg-slate-100 dark:border-white/10 dark:bg-neutral-900/80 dark:text-neutral-200 dark:hover:bg-neutral-800"
            data-tooltip-id="general-mepa-ai-tooltip"
            data-tooltip-content="Perche questo prodotto e stato proposto"
            aria-label="Mostra motivazioni del match"
          >
            <FiHelpCircle className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-4 flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/70 bg-white/90 shadow-inner dark:border-white/10 dark:bg-neutral-900/80">
          {thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt={productCandidatePrimaryText(candidate)}
              className="h-full w-full object-contain"
            />
          ) : (
            <FiPackage className="h-5 w-5 text-slate-400 dark:text-neutral-500" />
          )}
        </div>
        <div
          className={`min-w-0 flex-1 transition-opacity duration-200 ${showReasons ? "opacity-0" : "opacity-100"}`}
        >
          <p className="line-clamp-2 text-[13px] font-semibold leading-5 text-slate-900 dark:text-neutral-100">
            {productCandidatePrimaryText(candidate)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-neutral-400">
            {productCandidateMetaText(candidate)}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center rounded-full bg-white/90 px-2 py-1 font-semibold text-slate-700 ring-1 ring-slate-200 dark:bg-neutral-900/80 dark:text-neutral-200 dark:ring-white/10">
              {confidenceLabel(candidate)}
            </span>
            <span className="inline-flex items-center rounded-full bg-white/90 px-2 py-1 font-semibold text-slate-700 ring-1 ring-slate-200 dark:bg-neutral-900/80 dark:text-neutral-200 dark:ring-white/10">
              {quotationUsabilityLabel(candidate)}
            </span>
            <span className="inline-flex items-center rounded-full bg-white/90 px-2 py-1 font-semibold text-slate-700 ring-1 ring-slate-200 dark:bg-neutral-900/80 dark:text-neutral-200 dark:ring-white/10">
              {quantityLabel}
            </span>
          </div>
        </div>
      </div>

      <div
        className={`relative z-10 mt-4 flex flex-wrap items-center gap-2 transition-opacity duration-200 ${showReasons ? "opacity-0" : "opacity-100"}`}
      >
        {quantityEditable ? (
          <div className="flex min-w-[140px] items-center gap-2 rounded-2xl border border-slate-200 bg-white/90 px-3 py-2 text-[11px] dark:border-white/10 dark:bg-neutral-900/80">
            <span className="font-semibold text-slate-500 dark:text-neutral-400">Q.ta</span>
            <input
              type="number"
              min={0}
              value={quantity ?? ""}
              onChange={(event) => {
                event.stopPropagation();
                onQuantityChange?.(event.target.value);
              }}
              onClick={(event) => event.stopPropagation()}
              className="w-full bg-transparent text-[13px] font-semibold text-slate-900 outline-none dark:text-neutral-100"
            />
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-neutral-500">
              {String(unit ?? "PZ")
                .trim()
                .toUpperCase() || "PZ"}
            </span>
          </div>
        ) : null}

        {onSetPrimary ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onSetPrimary();
            }}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${isPrimary
              ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200"
              : "bg-white/90 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-neutral-900/80 dark:text-neutral-200 dark:ring-white/10 dark:hover:bg-neutral-800"
              }`}
          >
            <FiStar className="h-3.5 w-3.5" />
            Principale
          </button>
        ) : null}

        {onOpenProductDetails && productDetailsId ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onOpenProductDetails(candidate);
            }}
            className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 dark:bg-neutral-900/80 dark:text-neutral-200 dark:ring-white/10 dark:hover:bg-neutral-800"
          >
            <span>Apri scheda</span>
            <FiChevronRight className="h-3.5 w-3.5" />
          </button>
        ) : null}

        {onRemove ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onRemove();
            }}
            className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-200 dark:ring-rose-800/60"
          >
            <FiTrash2 className="h-3.5 w-3.5" />
            Rimuovi
          </button>
        ) : null}

        {onToggleSelect ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onToggleSelect();
            }}
            className={`ml-auto inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${selected
              ? "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-200"
              : "bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-neutral-200"
              }`}
          >
            {selected ? (
              <FiCheck className="h-3.5 w-3.5" />
            ) : (
              <FiArrowRight className="h-3.5 w-3.5" />
            )}
            {selected ? "Aggiunto" : "Aggiungi"}
          </button>
        ) : null}
      </div>

      <div
        className={`absolute inset-0 z-20 rounded-[24px] bg-slate-950/92 p-4 text-white transition-opacity duration-200 ${showReasons ? "overflow-y-auto opacity-100" : "pointer-events-none overflow-hidden opacity-0"}`}
        onMouseEnter={() => setShowReasons(true)}
        onMouseLeave={() => setShowReasons(false)}
        onClick={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.stopPropagation()}
        onWheel={(event) => event.stopPropagation()}
      >
        <div className="min-h-full pt-12 pb-2 pr-5">
          <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-300">
            Match reasons
          </p>
          <div className="mt-3 space-y-2 text-[12px] leading-5 text-slate-100">
            {reasons.map((reason, index) => (
              <p key={`${productCandidateRef(candidate)}-reason-${index}`}>• {reason}</p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ContextualManualSearchPanel({
  item,
  query,
  onQueryChange,
  onSearch,
  loading,
  searchMeta,
  results,
  manualSelections,
  onToggleCandidate,
  onRemoveManualSelection,
  onSetPrimary,
  onChangeQuantity,
  onConfirmSelections,
  onOpenProductDetails,
  saving,
}: {
  item: ExtractedItemView;
  query: string;
  onQueryChange: (value: string) => void;
  onSearch: () => void;
  loading: boolean;
  searchMeta: Partial<MepaProductSearchResponseData>;
  results: MepaAiProductCandidate[];
  manualSelections: ManualProductSelectionDraft[];
  onToggleCandidate: (candidate: MepaAiProductCandidate) => void;
  onRemoveManualSelection: (key: string) => void;
  onSetPrimary: (key: string) => void;
  onChangeQuantity: (key: string, value: string) => void;
  onConfirmSelections: () => void;
  onOpenProductDetails?: (candidate: any) => void;
  saving: boolean;
}) {
  const automaticCandidates = useMemo(() => getAutomaticCatalogCandidates(item), [item]);
  const selectedManualKeys = useMemo(() => new Set(manualSelections.map((selection) => selection.key)), [manualSelections]);
  const hasMultipleManualSelections = manualSelections.length > 1;
  const missingPrimary = hasMultipleManualSelections && !manualSelections.some((selection) => selection.isPrimary);
  const invalidQuantity = manualSelections.some((selection) => !hasValidManualQuantity(selection.quantity));
  const hasManualSelections = manualSelections.length > 0;
  // L'assenza di prodotti non blocca più il salvataggio: in quel caso la riga
  // viene confermata esplicitamente come richiesta descrittiva.
  const confirmDisabled = missingPrimary || invalidQuantity || saving;

  return (
    <div className="flex h-full flex-col gap-4 xl:flex-row">
      <div className="flex min-h-0 flex-col gap-4 xl:flex-[2]">
        <FDBox
          border
          radius="2xl"
          pad="lg"
          variant="gradient"
          shadow="sm"
          className="border-neutral-200/80 bg-white/90 dark:border-neutral-700/80 dark:bg-neutral-900/95"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Prodotti AI
              </p>
              <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                Proposta automatica e alternative generate dagli agenti. Restano visibili come
                confronto e non sono rimovibili.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:border-emerald-800 dark:text-emerald-200">
              <FiLayers className="h-3 w-3" />
              {automaticCandidates.length}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 max-h-[32vh] overflow-y-auto pr-1">
            {automaticCandidates.length ? (
              automaticCandidates.map((candidate, index) => (
                <CatalogCandidateCard
                  key={`${productCandidateRef(candidate)}-ai-${index}`}
                  candidate={candidate}
                  variant="ai"
                  quantity={baseItemQuantity(item)}
                  unit={baseItemUnit(item)}
                  onOpenProductDetails={onOpenProductDetails}
                />
              ))
            ) : (
              <EmptyState text="Nessun prodotto AI disponibile su questa riga." />
            )}
          </div>
        </FDBox>

        <FDBox
          border
          radius="2xl"
          pad="lg"
          variant="gradient"
          shadow="sm"
          className="flex min-h-0 flex-1 flex-col border-neutral-200/80 bg-white/90 dark:border-neutral-700/80 dark:bg-neutral-900/95"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Prodotti manuali
              </p>
              <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                Seleziona uno o più prodotti dalla ricerca. Se i manuali sono più di uno, scegli
                esplicitamente il principale.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 px-2 py-1 text-[10px] font-semibold text-sky-700 dark:border-sky-800 dark:text-sky-200">
              <FiPackage className="h-3 w-3" />
              {manualSelections.length}
            </span>
          </div>

          <div className="mt-4 flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 gap-3">
              {manualSelections.length ? manualSelections.map((selection) => (
                <CatalogCandidateCard
                  key={`${selection.key}-manual`}
                  candidate={selection.candidate}
                  variant="manual"
                  quantity={selection.quantity}
                  unit={selection.unit}
                  quantityEditable
                  isPrimary={selection.isPrimary}
                  onQuantityChange={(value) => onChangeQuantity(selection.key, value)}
                  onSetPrimary={manualSelections.length > 1 ? () => onSetPrimary(selection.key) : undefined}
                  onRemove={() => onRemoveManualSelection(selection.key)}
                  onOpenProductDetails={onOpenProductDetails}
                />
              )) : <EmptyState text="Nessun prodotto manuale ancora aggiunto." />}
            </div>

            <div className="mt-4 rounded-[22px] border border-dashed border-slate-200 bg-slate-50/90 p-4 dark:border-neutral-800 dark:bg-neutral-950/70">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Passaggio operativo verso Quotazioni
              </p>
              <p className="mt-2 text-[12px] leading-5 text-neutral-600 dark:text-neutral-300">
                Questa ricerca manuale serve solo quando vuoi confermare un prodotto da trasferire.
                Se invece non trovi alcun prodotto adatto, puoi tornare alla riga e validarla senza prodotto:
                il bridge la porterà in Quotazioni come richiesta descrittiva da lavorare lì.
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-[22px] border border-slate-200 bg-slate-50/90 p-4 dark:border-neutral-800 dark:bg-neutral-950/70">
            <div className="space-y-2 text-[11px] text-slate-500 dark:text-neutral-400">
              {/* Spiega all'utente che una selezione vuota è una scelta valida e intenzionale. */}
              {!hasManualSelections ? <p>Conferma senza prodotti per trasferire la riga come richiesta descrittiva.</p> : null}
              {missingPrimary ? <p>Con più prodotti manuali devi indicare quale elemento è il principale per il match governato.</p> : null}
              {invalidQuantity ? <p>Ogni prodotto manuale deve avere una quantità valida maggiore di zero.</p> : null}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] font-semibold text-slate-700 dark:text-neutral-200">
                Dati pronti per la quotazione
              </span>
              <FDButton
                radius="2xl"
                variant="solid"
                color="primary"
                onClick={onConfirmSelections}
                disabled={confirmDisabled}
              >
                {/* L'etichetta rende evidente quale tipo di riga verrà trasferito. */}
                {hasManualSelections ? "Salva per la quotazione" : "Usa richiesta descrittiva"}
              </FDButton>
            </div>
          </div>
        </FDBox>
      </div>

      <div className="flex min-h-0 flex-col xl:flex-[3]">
        <FDBox
          border
          radius="2xl"
          pad="lg"
          variant="gradient"
          shadow="xl"
          className="flex h-full min-h-0 flex-col border-neutral-200/80 bg-white/90 dark:border-neutral-700/80 dark:bg-neutral-900/95"
        >
          <div className="flex items-start justify-between gap-3 border-b border-neutral-100/80 pb-3 dark:border-neutral-800/80">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Ricerca manuale contestuale
              </p>
              <p className="mt-1 text-sm font-medium text-neutral-900 dark:text-neutral-50 line-clamp-2">
                {extractedItemTitle(item)}
              </p>
              <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                Ricerca RAG su catalogo prodotti con staging manuale e conferma finale.
              </p>
            </div>
          </div>

          <form
            className="mt-4"
            onSubmit={(event) => {
              event.preventDefault();
              onSearch();
            }}
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <FDInput
                value={query}
                onChange={(event: any) => onQueryChange(event.target.value)}
                placeholder="Cerca per descrizione, codice, brand, EAN..."
                size="md"
                radius="2xl"
                variant="outline"
                color="light"
                fullWidth
                leftIcon={<FiSearch className="text-slate-400" />}
              />
              <FDButton
                radius="2xl"
                variant="solid"
                color="success"
                icon={FiSearch({})}
                type="submit"
                disabled={loading || !query.trim()}
              >
                Cerca catalogo
              </FDButton>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
              <span>
                {loading
                  ? "Ricerca RAG in corso..."
                  : results.length
                    ? `${results.length} risultati disponibili`
                    : query.trim()
                      ? "Nessun risultato per questa ricerca"
                      : "Imposta una query per iniziare la ricerca"}
              </span>
              <span>
                Provider: {providerLabel(searchMeta.retrievalProvider)}
                {searchMeta.searchMode ? ` · ${searchMeta.searchMode}` : ""}
              </span>
            </div>
          </form>

          <div className="mt-4 min-h-0 flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {!loading && results.length
                ? results.map((candidate) => {
                  const key = productCandidateIdentity(candidate);
                  return (
                    <CatalogCandidateCard
                      key={`${productCandidateRef(candidate)}-result`}
                      candidate={candidate}
                      variant="result"
                      selected={selectedManualKeys.has(key)}
                      quantity={baseItemQuantity(item)}
                      unit={baseItemUnit(item)}
                      onToggleSelect={() => onToggleCandidate(candidate)}
                      onOpenProductDetails={onOpenProductDetails}
                    />
                  );
                })
                : null}
            </div>

            {!loading && !results.length ? (
              <div className="pt-6">
                <EmptyState
                  text={
                    query.trim()
                      ? "Nessun candidato RAG disponibile per questa query."
                      : "La ricerca contestuale carichera qui i candidati catalogo."
                  }
                />
              </div>
            ) : null}

            {loading ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={`manual-search-skeleton-${index}`}
                    className="animate-pulse rounded-[24px] border border-neutral-200 p-4 dark:border-neutral-800"
                  >
                    <div className="h-4 w-24 rounded bg-neutral-200 dark:bg-neutral-700" />
                    <div className="mt-4 h-4 w-3/4 rounded bg-neutral-200 dark:bg-neutral-700" />
                    <div className="mt-2 h-3 w-1/2 rounded bg-neutral-200 dark:bg-neutral-700" />
                    <div className="mt-4 h-10 rounded-2xl bg-neutral-200 dark:bg-neutral-700" />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </FDBox>
      </div>
    </div>
  );
}

/**
 * Builds a stable identity for catalog candidates so the detail panel does not show the same
 * product both as selected proposal and as alternative. Matching engines can return the same
 * candidate through bestMatches/substitutes with slightly different metadata, therefore the
 * identity intentionally checks strong ids first and falls back to normalized display text.
 */
function productCandidateIdentity(candidate: any) {
  const strongId =
    productCandidateProductDetailsId(candidate) ??
    candidate?.productId ??
    candidate?._id ??
    candidate?.id ??
    candidate?.product?._id ??
    candidate?.product?.id ??
    candidate?.catalogProductId ??
    candidate?.sku ??
    candidate?.ean ??
    candidate?.code ??
    candidate?.manufacturerCode;

  return String(strongId ?? productCandidatePrimaryText(candidate) ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function uniqueProductCandidates(candidates: any[], excludedCandidates: any[] = []) {
  const seen = new Set(excludedCandidates.map(productCandidateIdentity).filter(Boolean));
  const result: any[] = [];
  for (const candidate of candidates) {
    const identity = productCandidateIdentity(candidate);
    if (!identity || seen.has(identity)) continue;
    seen.add(identity);
    result.push(candidate);
  }
  return result;
}

/**
 * Associa ogni candidato all'azione che il backend accetta per la sua collezione di origine.
 *
 * Prima di questo fix tutte le righe mostrate come "alternative" venivano trattate come
 * sostituti, anche quando provenivano da `bestMatches`: in quel caso il backend rispondeva
 * correttamente con `MEPA_PRODUCT_MATCH_NOT_SUBSTITUTE`.
 */
function buildCandidateValidationKindMap(bestMatches: any[], substitutes: any[]) {
  // La mappa conserva l'origine anche dopo che l'elenco visibile viene deduplicato.
  const validationKindByIdentity = new Map<string, "best" | "substitute">();

  // Ogni elemento della raccolta bestMatches deve usare l'azione VALIDATE_BEST_MATCH.
  bestMatches.forEach((candidate) => {
    // La stessa identità stabile usata dalla deduplicazione collega candidato e azione.
    const identity = productCandidateIdentity(candidate);
    // Un candidato privo di identità non entra nell'elenco deduplicato e può essere ignorato.
    if (identity) validationKindByIdentity.set(identity, "best");
  });

  // Ogni vero sostituto deve usare l'azione VALIDATE_SUBSTITUTE.
  substitutes.forEach((candidate) => {
    // Calcoliamo l'identità prima di verificare se il prodotto era già presente tra i best match.
    const identity = productCandidateIdentity(candidate);
    // In caso di duplicato manteniamo l'origine bestMatches, che è quella prioritaria in interfaccia.
    if (identity && !validationKindByIdentity.has(identity)) {
      // Registriamo "substitute" soltanto per candidati realmente provenienti dalla relativa raccolta.
      validationKindByIdentity.set(identity, "substitute");
    }
  });

  // La mappa pronta verrà interrogata quando l'utente preme "Usa alternativa".
  return validationKindByIdentity;
}

function productCandidateReasonLines(candidate: any): string[] {
  const reasons = Array.isArray(candidate?.matchReasons)
    ? candidate.matchReasons.filter(Boolean).map((reason: any) => String(reason))
    : [];
  if (reasons.length) return reasons;
  const fallback = String(
    candidate?.rationale ??
    "Il sistema ha selezionato il candidato con la migliore compatibilita disponibile."
  ).trim();
  return fallback ? [fallback] : [];
}

function productCandidateThumbnailUrl(candidate: any) {
  return (
    String(
      candidate?.thumbnailUrl ??
      candidate?.anteprima ??
      candidate?.imageUrl ??
      candidate?.pictureUrl ??
      candidate?.image ??
      ""
    ).trim() || null
  );
}

function baseItemQuantity(item: ExtractedItemView) {
  const quantity = Number(item.quantity ?? 0);
  return Number.isFinite(quantity) && quantity > 0 ? String(quantity) : "1";
}

function baseItemUnit(item: ExtractedItemView) {
  return (
    String(item.unit ?? "PZ")
      .trim()
      .toUpperCase() || "PZ"
  );
}

function createManualSelectionDraft(
  candidate: any,
  item: ExtractedItemView,
  options?: Partial<Pick<ManualProductSelectionDraft, "isPrimary" | "primarySource">>
): ManualProductSelectionDraft {
  return {
    key:
      productCandidateIdentity(candidate) ||
      `${productCandidateRef(candidate)}:${productCandidatePrimaryText(candidate)}`,
    candidate: candidate && typeof candidate === "object" ? { ...candidate } : {},
    quantity: String(candidate?.quantity ?? candidate?.selectedQuantity ?? baseItemQuantity(item)),
    unit:
      String(candidate?.unit ?? candidate?.selectedUnit ?? item.unit ?? "PZ")
        .trim()
        .toUpperCase() || "PZ",
    isPrimary: Boolean(options?.isPrimary),
    primarySource: options?.primarySource ?? "auto",
  };
}

type ManualPrimarySource = ManualProductSelectionDraft["primarySource"];

function cloneManualSelectionDraft(
  draft: ManualProductSelectionDraft,
  overrides: Partial<ManualProductSelectionDraft> = {}
): ManualProductSelectionDraft {
  const primarySource: ManualPrimarySource = overrides.primarySource ?? draft.primarySource;
  return {
    key: overrides.key ?? draft.key,
    candidate:
      overrides.candidate && typeof overrides.candidate === "object"
        ? { ...overrides.candidate }
        : draft.candidate && typeof draft.candidate === "object"
          ? { ...draft.candidate }
          : {},
    quantity: String(overrides.quantity ?? draft.quantity ?? "").trim(),
    unit:
      String(overrides.unit ?? draft.unit ?? "PZ")
        .trim()
        .toUpperCase() || "PZ",
    isPrimary: overrides.isPrimary ?? draft.isPrimary,
    primarySource,
  };
}

function normalizeManualSelectionDrafts(
  drafts: ManualProductSelectionDraft[]
): ManualProductSelectionDraft[] {
  const uniqueDrafts = drafts.reduce<ManualProductSelectionDraft[]>((acc, draft) => {
    const key = String(draft?.key ?? "").trim();
    if (!key || acc.some((current) => current.key === key)) return acc;
    acc.push(cloneManualSelectionDraft(draft));
    return acc;
  }, []);

  const explicitPrimary = uniqueDrafts.find(
    (draft) => draft.isPrimary && draft.primarySource === "explicit"
  );
  if (explicitPrimary) {
    return uniqueDrafts.map<ManualProductSelectionDraft>((draft) =>
      cloneManualSelectionDraft(draft, {
        isPrimary: draft.key === explicitPrimary.key,
        primarySource: draft.key === explicitPrimary.key ? "explicit" : "auto",
      })
    );
  }

  if (uniqueDrafts.length === 1) {
    return uniqueDrafts.map<ManualProductSelectionDraft>((draft) =>
      cloneManualSelectionDraft(draft, {
        isPrimary: true,
        primarySource: "auto",
      })
    );
  }

  return uniqueDrafts.map<ManualProductSelectionDraft>((draft) =>
    cloneManualSelectionDraft(draft, {
      isPrimary: false,
      primarySource: "auto",
    })
  );
}

function restoreManualSelectionDrafts(item: ExtractedItemView, localSelections?: ManualProductSelectionDraft[] | null): ManualProductSelectionDraft[] {
  if (Array.isArray(localSelections) && localSelections.length) {
    return normalizeManualSelectionDrafts(localSelections.map<ManualProductSelectionDraft>((draft) => cloneManualSelectionDraft(draft)));
  }

  const persistedProductLinks = Array.isArray(item.quotationLinks)
    ? item.quotationLinks.filter((link): link is MepaQuotationLink => link?.kind === "PRODUCT" && Boolean(link?.productId))
    : [];
  if (persistedProductLinks.length) {
    const mapped = persistedProductLinks.map<ManualProductSelectionDraft>((link, index) => createManualSelectionDraft({
      source: "products",
      productId: link.productId,
      title: link.dettagli_prodotto?.descrizione ?? extractedItemTitle(item),
      brand: link.dettagli_prodotto?.marca ?? null,
      manufacturerCode: link.dettagli_prodotto?.codiceProduttore ?? null,
      ean: link.dettagli_prodotto?.codiceEAN ?? null,
      buyerCode: link.codice_buyer ?? null,
      quantity: link.quantita ?? item.quantity ?? 1,
      unit: item.unit ?? "PZ",
      candidateRef: link.linkId ?? link.productId,
    }, item, {
      isPrimary: index === 0,
      primarySource: "explicit",
    }));
    return normalizeManualSelectionDrafts(mapped);
  }

  const persistedSelections = getItemSelectedProducts(item);
  if (!persistedSelections.length) return [];

  const mapped = persistedSelections.map<ManualProductSelectionDraft>(
    (selection: any, index: number) =>
      createManualSelectionDraft(selection, item, {
        isPrimary: Boolean(selection?.isPrimary ?? index === 0),
        primarySource: "explicit",
      })
  );
  return normalizeManualSelectionDrafts(mapped);
}

function hasValidManualQuantity(quantity: string) {
  const normalized = String(quantity ?? "").trim();
  const value = Number(normalized);
  return normalized !== "" && Number.isFinite(value) && value > 0;
}

function serializeManualSelectionDraft(draft: ManualProductSelectionDraft) {
  const candidate = draft?.candidate && typeof draft.candidate === "object" ? draft.candidate : {};
  return {
    source: candidate?.source ?? "products",
    productId:
      productCandidateProductDetailsId(candidate) ?? candidate?.productId ?? candidate?.id ?? null,
    title: productCandidatePrimaryText(candidate),
    brand: candidate?.brand ?? null,
    manufacturerCode: candidate?.manufacturerCode ?? candidate?.code ?? null,
    ean: candidate?.ean ?? null,
    buyerCode: candidate?.buyerCode ?? null,
    sourcePriority: candidate?.sourcePriority ?? "UNKNOWN",
    scores: candidate?.scores ?? {},
    rationale: candidate?.rationale ?? null,
    matchReasons: Array.isArray(candidate?.matchReasons) ? candidate.matchReasons : [],
    verificationNotes: Array.isArray(candidate?.verificationNotes)
      ? candidate.verificationNotes
      : [],
    quotationUsability: candidate?.quotationUsability ?? null,
    warnings: Array.isArray(candidate?.warnings) ? candidate.warnings : [],
    recommendationType: candidate?.recommendationType ?? null,
    confidence: candidate?.confidence ?? null,
    candidateRef: productCandidateRef(candidate),
    quantity: Number(draft.quantity),
    unit: draft.unit,
    isPrimary: draft.isPrimary,
  };
}

function buildManualOverridePayload(drafts: ManualProductSelectionDraft[]) {
  const normalizedDrafts = normalizeManualSelectionDrafts(drafts).filter((draft) =>
    hasValidManualQuantity(draft.quantity)
  );
  if (!normalizedDrafts.length) return null;

  const selectedProducts = normalizedDrafts.map(serializeManualSelectionDraft);
  const primaryProduct =
    selectedProducts.find((product) => product.isPrimary) ?? selectedProducts[0];
  const selectedCandidateRef = String(primaryProduct?.candidateRef ?? "").trim() || null;

  return {
    selectedCandidateRef,
    manualProduct: {
      ...primaryProduct,
      selectedProducts,
      manualSelectionMode: selectedProducts.length > 1 ? "MULTI" : "SINGLE",
      stagedSelectionsCount: selectedProducts.length,
      uiVersion: "MEPA_CONTEXTUAL_MANUAL_SEARCH_V1",
      selectedAt: new Date().toISOString(),
    },
  };
}

function getAutomaticCatalogCandidates(item: ExtractedItemView) {
  return uniqueProductCandidates([...getItemBestMatches(item), ...getItemSubstitutes(item)]);
}

/**
 * CustomerPanel-inspired card wrapper for every block in the product detail drawer.
 *
 * The goal is to make this drawer feel like a NEX "scheda" rather than a technical AI report:
 * title + short description + optional actions in the header, then compact SectionBlock content.
 */
function ProductSectionCard({
  title,
  description,
  children,
  rightContent,
  dotClassName = "bg-sky-500",
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  rightContent?: React.ReactNode;
  dotClassName?: string;
}) {
  return (
    <SectionContainer className="overflow-hidden bg-white/90 dark:bg-neutral-900/70">
      <SectionHeader
        title={title}
        description={description}
        rightContent={rightContent}
        dotClassName={dotClassName}
      />
      <div className="p-4 space-y-3">{children}</div>
    </SectionContainer>
  );
}

function productDisplayValue(value: unknown) {
  const normalized = String(value ?? "").trim();
  return normalized || "n.d.";
}

function linkedRequirementPreviewText(row: Record<string, any>): string {
  const direct = row.text ?? row.description ?? row.sourceText;
  if (direct) return String(direct).trim();
  return [row.key, row.value].filter(Boolean).map((value) => String(value).trim()).join(": ");
}

function linkedRequirementPreviewMeta(row: Record<string, any>): string | null {
  const parts = [
    row.documentTitle ?? row.documentName,
    typeof row.page === "number" ? `pag. ${row.page}` : null,
    row.sectionTitle ?? row.groupName,
  ].filter(Boolean);
  return parts.length ? parts.map((part) => String(part)).join(" · ") : null;
}

function LinkedRequirementsDetailCard({ item }: { item: ExtractedItemView }) {
  const rows = getItemStructuredTechnicalRequirementPreviews(item);
  const count = getItemStructuredTechnicalRequirementCount(item);
  if (!rows.length && count <= 0) return null;

  return (
    <ProductSectionCard
      title={`Requisiti collegati${count ? ` (${count})` : ""}`}
      description="Specifiche tecniche, funzionali o contrattuali che qualificano la voce di soluzione."
      dotClassName="bg-violet-500"
    >
      <div className="space-y-2">
        {rows.slice(0, 8).map((row, index) => {
          const text = linkedRequirementPreviewText(row);
          const meta = linkedRequirementPreviewMeta(row);
          return (
            <SectionBlock
              key={`${String(row.id ?? row.key ?? "req")}-${index}`}
              className="bg-white/70 dark:bg-neutral-900/40"
            >
              <p className="text-[12px] font-semibold leading-5 text-neutral-900 dark:text-neutral-100">
                {text || `Requisito collegato ${index + 1}`}
              </p>
              {meta ? (
                <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">{meta}</p>
              ) : null}
            </SectionBlock>
          );
        })}
        {count > rows.slice(0, 8).length ? (
          <p className="px-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            + {count - rows.slice(0, 8).length} requisiti ulteriori collegati alla stessa voce.
          </p>
        ) : null}
      </div>
    </ProductSectionCard>
  );
}

/**
 * Summary card for the selected tender row.
 *
 * This mirrors the customer "Anagrafica" summary: compact pills first, then a small key/value block.
 * The row is the canonical tender requirement, so the drawer no longer duplicates it elsewhere.
 */
function ProductDetailHero({ item }: { item: ExtractedItemView }) {
  const state = productRowVisualState(item);
  const candidate = getTopProductCandidate(item);
  const bucket = productMatchBucket(item);
  const confidenceScore = candidate ? Number(candidate?.scores?.final ?? 0) : null;
  const isServiceRow = isServiceOrSolutionRequirementRow(item);
  const statusTone: ProductDetailPillTone = isServiceRow
    ? "sky"
    : bucket === "READY"
      ? "emerald"
      : bucket === "BUYER_REVIEW"
        ? "amber"
        : "rose";
  const quantity =
    item.quantity != null ? `${item.quantity} ${String(item.unit ?? "PZ").toUpperCase()}` : "n.d.";
  const tenderScope = getItemTenderScope(item);
  const documentSection = getItemDocumentSection(item);
  const brand = productDisplayValue(item.match?.technicalAttributes?.brand ?? item.match?.brand);
  const model = productDisplayValue(item.match?.technicalAttributes?.model ?? item.match?.model);

  return (
    <ProductSectionCard
      title={isServiceRow ? "Voce servizio / soluzione" : "Riga gara"}
      description={
        isServiceRow
          ? "Voce estratta dalle tabelle di gara: non è un articolo catalogo, ma una componente da validare tecnicamente e commercialmente."
          : "Dati estratti dai documenti e usati come base per l'associazione automatica catalogo."
      }
      dotClassName="bg-blue-500"
      rightContent={
        <div className="hidden shrink-0 flex-wrap justify-end gap-2 sm:flex">
          <ProductDetailPill tone={statusTone}>{state.title}</ProductDetailPill>
          {confidenceScore != null ? (
            <ProductDetailPill tone="blue">
              confidenza: {scorePct(confidenceScore)}
            </ProductDetailPill>
          ) : null}
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-2 sm:hidden">
        <ProductDetailPill tone={statusTone}>{state.title}</ProductDetailPill>
        {confidenceScore != null ? (
          <ProductDetailPill tone="blue">confidenza: {scorePct(confidenceScore)}</ProductDetailPill>
        ) : null}
      </div>

      <SectionBlock contentClassName="space-y-2">
        <SectionKeyValue k="Descrizione" v={extractedItemTitle(item)} />
        {tenderScope ? <SectionKeyValue k="Lotto" v={tenderScope.value} /> : null}
        {documentSection ? <SectionKeyValue k="Sezione documento" v={documentSection} /> : null}
        {isServiceRow ? (
          <>
            <SectionKeyValue k="Tipo" v="Servizio / soluzione" />
            <SectionKeyValue k="Quantità / UM" v={quantity} />
            <SectionKeyValue k="Catalogo" v="non applicabile" />
            <SectionKeyValue k="Validazione" v="tecnica/commerciale" />
          </>
        ) : (
          <>
            <SectionKeyValue k="Quantità / UM" v={quantity} />
            <SectionKeyValue k="Brand" v={brand} />
            <SectionKeyValue k="Modello" v={model} />
          </>
        )}
      </SectionBlock>
    </ProductSectionCard>
  );
}

/**
 * Catalog proposal card.
 *
 * The previous version split proposal, reasons and checks into separated boxes. This version keeps
 * them in one customer-style card because they are one business object: the proposed catalog match.
 */
function ProductRecommendationPanel({
  candidate,
  itemId,
  kind,
  onUseQuotationLink,
  onOpenProductDetails,
  onOpenManualSearch,
}: {
  candidate: any;
  itemId: string;
  kind: "best" | "substitute" | "manual";
  onUseQuotationLink?: (params: { itemId: string; candidate: any; kind: "best" | "substitute" }) => void;
  onOpenProductDetails?: (candidate: any) => void;
  onOpenManualSearch?: () => void;
}) {
  const ref = productCandidateRef(candidate);
  const checks = productCheckNotes(candidate).slice(0, 4);
  const matchReasons = Array.isArray(candidate?.matchReasons)
    ? candidate.matchReasons.slice(0, 4)
    : [];
  const score = Number(candidate?.scores?.final ?? 0);
  const productDetailsId = productCandidateProductDetailsId(candidate);

  return (
    <ProductSectionCard
      title="Proposta catalogo"
      description={kind === "manual" ? "Prodotto selezionato manualmente dall'utente nel flusso di review." : "Prodotto associato automaticamente prima del passaggio al flusso Quotazioni."}
      dotClassName={kind === "manual" ? "bg-sky-500" : "bg-emerald-500"}
      rightContent={
        <div className="flex flex-wrap justify-end gap-2">
          {onOpenManualSearch ? (
            <SectionActionButton onClick={onOpenManualSearch}>
              <span>Ricerca manuale</span>
            </SectionActionButton>
          ) : null}
          {onUseQuotationLink && kind !== "manual" ? (
            <SectionActionButton
              onClick={() => onUseQuotationLink({ itemId, candidate, kind })}
            >
              <span>{kind === "best" ? "Usa proposta" : "Usa sostituto"}</span>
            </SectionActionButton>
          ) : null}
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <ProductDetailPill tone={kind === "manual" ? "sky" : kind === "best" ? "emerald" : "sky"}>{kind === "manual" ? "Selezione manuale" : productRecommendationLabel(candidate, kind)}</ProductDetailPill>
        <ProductDetailPill tone="slate">{confidenceLabel(candidate)}</ProductDetailPill>
        <ProductDetailPill tone="blue">{scorePct(score)}</ProductDetailPill>
        <ProductDetailPill tone="emerald">{quotationUsabilityLabel(candidate)}</ProductDetailPill>
      </div>

      <SectionBlock contentClassName="space-y-2">
        <SectionKeyValue k="Prodotto" v={productCandidatePrimaryText(candidate)} />
        <SectionKeyValue k="Dettagli" v={productCandidateMetaText(candidate)} />
        <SectionKeyValue k="Riferimento" v={ref || "n.d."} />
      </SectionBlock>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <SectionBlock title="perché è stato scelto" className="bg-white/70 dark:bg-neutral-900/40">
          <div className="space-y-2 text-[11px] leading-5 text-neutral-700 dark:text-neutral-300">
            {matchReasons.length ? (
              matchReasons.map((reason: any, index: number) => (
                <p key={index}>• {String(reason)}</p>
              ))
            ) : (
              <p>
                {candidate?.rationale ??
                  "Il sistema ha selezionato il candidato con la migliore compatibilità disponibile."}
              </p>
            )}
          </div>
        </SectionBlock>

        <SectionBlock title="controlli automatici" className="bg-white/70 dark:bg-neutral-900/40">
          <div className="space-y-2 text-[11px] leading-5 text-neutral-700 dark:text-neutral-300">
            {checks.length ? (
              checks.map((note, index) => <p key={index}>• {String(note)}</p>)
            ) : (
              <p>Nessuna anomalia automatica rilevata dagli agenti.</p>
            )}
          </div>
        </SectionBlock>
      </div>

      {productDetailsId && onOpenProductDetails ? (
        <div className="flex justify-end">
          <SectionActionButton onClick={() => onOpenProductDetails(candidate)}>
            <span>Apri scheda prodotto</span>
          </SectionActionButton>
        </div>
      ) : null}
    </ProductSectionCard>
  );
}

/**
 * Returns the chunk id used by the global EvidenceViewer.
 * Product evidence payloads have evolved over time, so the UI accepts the most common aliases.
 */
function productEvidenceChunkId(ref: any) {
  const sourceChunkIds = Array.isArray(ref?.sourceChunkIds) ? ref.sourceChunkIds : [];
  return String(ref?.chunkId ?? ref?.sourceChunkId ?? sourceChunkIds[0] ?? ref?.id ?? "").trim();
}

/**
 * Builds a buyer-readable label for a source without exposing raw chunk ids as the main content.
 * Chunk ids remain only in the click target internals because the useful UX is opening the evidence,
 * not asking the user to interpret technical identifiers.
 */
function productEvidenceLabel(ref: any, index: number) {
  const documentName = String(
    ref?.documentName ??
    ref?.documentTitle ??
    ref?.fileName ??
    ref?.sourceDocumentName ??
    (ref?.documentId ? `${ref.documentId.split("-")[2]}` : null) ??
    "Documento gara"
  ).trim();
  const page = ref?.page ?? ref?.pageNumber ?? ref?.pages?.[0];
  const pageLabel = page ? ` · pag. ${page}` : "";
  return `${documentName || `Fonte ${index + 1}`}${pageLabel}`;
}

/**
 * Source list used in the product detail drawer.
 * In this context sources open a nested panel so the shell can reuse the same
 * multi-drawer animation pattern used by quotazioni.
 */
function ProductEvidenceSources({
  evidenceRefs,
  onOpenEvidence,
}: {
  evidenceRefs: Array<Record<string, any>>;
  onOpenEvidence?: (chunkId: string) => void;
}) {
  if (!Array.isArray(evidenceRefs) || !evidenceRefs.length) {
    return (
      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
        Nessuna evidenza documentale disponibile.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {evidenceRefs.slice(0, 5).map((ref: any, index: number) => {
        const chunkId = productEvidenceChunkId(ref);
        const label = productEvidenceLabel(ref, index);
        const sourceType = String(ref?.sourceType ?? ref?.kind ?? "evidenza").trim();
        const content = (
          <>
            <span className="min-w-0 flex-1 text-left">
              <span className="block truncate text-[11px] font-semibold text-neutral-900 dark:text-neutral-100">
                Fonte {index + 1}
              </span>
              <span className="block truncate text-[10px] text-neutral-500 dark:text-neutral-400">
                {label}
              </span>
            </span>
            <SectionPill>{sourceType || "evidenza"}</SectionPill>
          </>
        );

        if (!chunkId || !onOpenEvidence) {
          return (
            <div
              key={`${label}-${index}`}
              className="flex items-center gap-3 rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-3 dark:border-neutral-800/70 dark:bg-neutral-900/40"
            >
              {content}
            </div>
          );
        }

        return (
          <button
            key={`${chunkId}-${index}`}
            type="button"
            onClick={() => onOpenEvidence(chunkId)}
            className="flex w-full items-center gap-3 rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-3 text-left transition hover:bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-sky-300 dark:border-neutral-800/70 dark:bg-neutral-900/40 dark:hover:bg-neutral-900"
            title="Apri evidenza documentale"
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Detailed business summary for one extracted tender row.
 *
 * Layout principle: same order as CustomersPanel summary.
 * 1) row identity/summary;
 * 2) catalog proposal;
 * 3) normalized/technical data;
 * 4) sources;
 * 5) alternatives.
 */
function ExtractedItemCard({
  item,
  onValidate,
  onValidateProductMatch,
  onUseQuotationLink,
  onEdit,
  onOpenProductDetails,
  onOpenManualSearch,
  onOpenEvidence,
  hideInlineActions = false,
  isDev,
}: {
  item: ExtractedItemView;
  onValidate?: (params: any) => void;
  onValidateProductMatch?: (params: any) => void;
  onUseQuotationLink?: (params: { itemId: string; candidate: any; kind: "best" | "substitute" }) => void;
  onEdit?: () => void;
  onOpenProductDetails?: (candidate: any) => void;
  onOpenManualSearch?: () => void;
  onOpenEvidence?: (chunkId: string) => void;
  hideInlineActions?: boolean;
  isDev: boolean;
}) {
  const itemId = String(item._id ?? extractedItemId(item));
  const evidenceRefs = getItemEvidenceRefs(item);
  const technicalAttributes =
    item.match?.technicalAttributes && typeof item.match.technicalAttributes === "object"
      ? item.match.technicalAttributes
      : {};
  const topCandidate = getTopProductCandidate(item);
  const best = getItemBestMatches(item);
  const substitutes = getItemSubstitutes(item);
  const selectedProduct = getItemSelectedProduct(item);
  const recommendationKind = selectedProduct
    ? "manual"
    : best.length > 0
      ? "best"
      : substitutes.length > 0
        ? "substitute"
        : "none";
  const primaryCandidate = selectedProduct ?? topCandidate;
  const isServiceRow = isServiceOrSolutionRequirementRow(item);
  const isCatalogComponent = isCatalogComponentRow(item);
  const isBundleParent = isCompositeBundleParentRow(item);
  const parentLabel = solutionParentLabel(item);
  const visibleTechnicalAttributes = orderedProductAttributes(technicalAttributes).slice(0, 6);
  // Conserviamo l'origine dei candidati prima di unirli e deduplicarli nell'elenco delle alternative.
  const alternativeValidationKindByIdentity = buildCandidateValidationKindMap(best, substitutes);
  // L'elenco grafico continua a escludere la proposta principale e gli eventuali duplicati.
  const alternatives = uniqueProductCandidates(
    selectedProduct ? [...best, ...substitutes] : substitutes,
    [primaryCandidate, selectedProduct, topCandidate].filter(Boolean)
  );

  return (
    <div className="space-y-3">
      <ProductDetailHero item={item} />

      {isCatalogComponent || isBundleParent ? (
        <ProductSectionCard
          title={isCatalogComponent ? "Componente di soluzione" : "Bundle soluzione"}
          description={
            isCatalogComponent
              ? "Questo elemento è stato scomposto da una voce di soluzione composta e può essere risolto tramite Catalog Grounding."
              : "Questa è la riga contrattuale padre: conserva il perimetro della fornitura e collega componenti catalogabili/manuali."
          }
          dotClassName={isCatalogComponent ? "bg-emerald-500" : "bg-violet-500"}
        >
          <SectionBlock>
            <div className="grid gap-2 text-[11px] text-neutral-600 dark:text-neutral-300 sm:grid-cols-2">
              <SectionKeyValue k="Tipo" v={String(technicalAttributes.itemType ?? "soluzione")} />
              <SectionKeyValue k="Decisione" v={String(technicalAttributes.bundleDecision ?? "n.d.")} />
              <SectionKeyValue k="Componenti catalogabili" v={String(technicalAttributes.catalogableComponentCount ?? (isCatalogComponent ? 1 : 0))} />
              <SectionKeyValue k="Componenti manuali" v={String(technicalAttributes.manualComponentCount ?? 0)} />
            </div>
            {parentLabel ? (
              <p className="mt-3 rounded-2xl bg-slate-50 px-3 py-2 text-[11px] leading-5 text-slate-600 ring-1 ring-slate-200 dark:bg-white/5 dark:text-neutral-300 dark:ring-white/10">
                <span className="font-bold text-slate-800 dark:text-neutral-100">Voce padre:</span>{" "}
                {parentLabel}
              </p>
            ) : null}
          </SectionBlock>
        </ProductSectionCard>
      ) : null}

      <LinkedRequirementsDetailCard item={item} />

      {primaryCandidate && recommendationKind !== "none" ? (
        <ProductRecommendationPanel
          candidate={primaryCandidate}
          itemId={itemId}
          kind={recommendationKind === "manual" ? "manual" : recommendationKind === "substitute" ? "substitute" : "best"}
          onUseQuotationLink={onUseQuotationLink}
          onOpenProductDetails={onOpenProductDetails}
          onOpenManualSearch={onOpenManualSearch}
        />
      ) : isServiceRow ? (
        <ProductSectionCard
          title="Modalità di validazione"
          description="La riga rappresenta una soluzione o un servizio: il catalogo prodotti non è il canale corretto di risoluzione automatica."
          dotClassName="bg-violet-500"
        >
          <SectionBlock>
            <p className="text-[11px] font-semibold text-neutral-900 dark:text-neutral-100">
              Validazione tecnica/commerciale richiesta
            </p>
            <p className="mt-1 text-[11px] leading-5 text-neutral-500 dark:text-neutral-400">
              Controlla quantità, perimetro di servizio, requisiti collegati, effort, integrazione,
              SLA, deliverable, manutenzione e sostenibilità economica della soluzione.
            </p>
          </SectionBlock>
        </ProductSectionCard>
      ) : (
        <ProductSectionCard
          title="Proposta catalogo"
          description="Nessuna associazione automatica disponibile."
          dotClassName="bg-rose-500"
          rightContent={onOpenManualSearch ? (
            <SectionActionButton onClick={onOpenManualSearch}>
              <span>Ricerca manuale</span>
            </SectionActionButton>
          ) : null}
        >
          <SectionBlock>
            <p className="text-[11px] font-semibold text-neutral-900 dark:text-neutral-100">Nessun prodotto consigliato disponibile</p>
            <p className="mt-1 text-[11px] leading-5 text-neutral-500 dark:text-neutral-400">
              Gli agenti non hanno prodotto una proposta catalogo sufficientemente affidabile. Procedi con ricerca manuale o correzione della riga estratta.
            </p>
          </SectionBlock>
        </ProductSectionCard>
      )}

      <ProductSectionCard
        title="Dati estratti e normalizzati"
        description="Campi tecnici prodotti dal processo di estrazione e matching."
        dotClassName="bg-slate-400"
        rightContent={
          onEdit ? (
            <SectionActionButton onClick={onEdit}>
              <span>Correggi dati</span>
            </SectionActionButton>
          ) : null
        }
      >
        <div className={`grid grid-cols-1 gap-2 ${isDev && "sm:grid-cols-2"}`}>
          <SectionBlock className="bg-white/70 dark:bg-neutral-900/40" contentClassName="space-y-2">
            <SectionKeyValue
              k="Decisione estrazione"
              v={String(item.match?.decisionReasonCode ?? item.match?.decisionReason ?? "n.d.")}
            />
            <SectionKeyValue
              k="Equivalenza ammessa"
              v={String(item.match?.equivalenceAllowed ?? "n.d.")}
            />
            <SectionKeyValue
              k="Modello esatto"
              v={String(item.match?.exactModelRequired ?? "n.d.")}
            />
            <SectionKeyValue
              k="Source line"
              v={String(item.match?.sourceLineId ?? item.match?.lineId ?? "n.d.")}
            />
          </SectionBlock>

          {isDev && (
            <SectionBlock
              title="attributi tecnici"
              className="bg-white/70 dark:bg-neutral-900/40"
              contentClassName="space-y-2"
            >
              {visibleTechnicalAttributes.length > 0 ? (
                visibleTechnicalAttributes.map(([key, value]) => (
                  <SectionKeyValue
                    key={key}
                    k={humanizeProductAttributeKey(key)}
                    v={formatProductAttributeValue(key, value)}
                  />
                ))
              ) : (
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Nessun attributo tecnico disponibile.
                </p>
              )}
            </SectionBlock>
          )}
        </div>
      </ProductSectionCard>

      <ProductSectionCard
        title="Fonti e tracciabilità"
        description="Apri l'evidenza documentale collegata alla riga."
        dotClassName="bg-blue-500"
      >
        <ProductEvidenceSources
          evidenceRefs={evidenceRefs as Array<Record<string, any>>}
          onOpenEvidence={onOpenEvidence}
        />
      </ProductSectionCard>

      {alternatives.length > 0 ? (
        <ProductSectionCard title={`Prodotti alternativi (${alternatives.length})`} description="Candidati secondari deduplicati rispetto alla proposta principale." dotClassName="bg-sky-500">
          <div className="space-y-2">
            {alternatives.slice(0, 3).map((candidate: any, index: number) => {
              // Recuperiamo l'origine conservata prima della deduplicazione per scegliere l'azione corretta.
              const validationKind =
                alternativeValidationKindByIdentity.get(productCandidateIdentity(candidate));

              // Tutte le alternative visibili provengono da bestMatches o substitutes e devono avere un'origine.
              if (!validationKind) return null;

              // La struttura grafica resta invariata: cambia soltanto il tipo inviato alla validazione.
              return (
                <SectionBlock key={`${productCandidateRef(candidate)}-${index}`} className="bg-white/70 dark:bg-neutral-900/40">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <ProductDetailPill tone="sky">Alternativa</ProductDetailPill>
                        <ProductDetailPill tone="slate">{confidenceLabel(candidate)}</ProductDetailPill>
                        <ProductDetailPill tone="blue">{scorePct(Number(candidate?.scores?.final ?? 0))}</ProductDetailPill>
                      </div>
                      <p className="mt-2 text-[13px] font-semibold leading-5 text-neutral-900 dark:text-neutral-100">{productCandidatePrimaryText(candidate)}</p>
                      <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">{productCandidateMetaText(candidate)}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                      {productCandidateProductDetailsId(candidate) && onOpenProductDetails ? (
                        <SectionActionButton onClick={() => onOpenProductDetails(candidate)}>
                          <span>Scheda</span>
                        </SectionActionButton>
                      ) : null}
                      {onUseQuotationLink ? (
                        <SectionActionButton
                          // Il tipo non dipende più dalla label "alternativa", ma dalla raccolta restituita dal backend.
                          onClick={() => onUseQuotationLink({ itemId, candidate, kind: validationKind })}
                        >
                          <span>Usa alternativa</span>
                        </SectionActionButton>
                      ) : null}
                    </div>
                  </div>
                </SectionBlock>
              );
            })}
          </div>
        </ProductSectionCard>
      ) : null}

      {!hideInlineActions ? (
        <ProductSectionCard
          title="Azioni operative"
          description="Le validazioni alimentano il successivo flusso Quotazioni, anche quando una riga validata senza prodotto diventa richiesta descrittiva."
          dotClassName="bg-emerald-500"
        >
          <div className="flex flex-wrap gap-2">
            <SectionActionButton onClick={() => onEdit?.()}>
              <span>Correggi</span>
            </SectionActionButton>
            <SectionActionButton
              onClick={() =>
                onValidate?.({
                  targetType: "EXTRACTED_ITEM",
                  targetId: itemId,
                  decision: "VALIDATED",
                })
              }
            >
              <span>Valida</span>
            </SectionActionButton>
            <SectionActionButton
              onClick={() =>
                onValidate?.({
                  targetType: "EXTRACTED_ITEM",
                  targetId: itemId,
                  decision: "NEEDS_REVIEW",
                })
              }
            >
              <span>Segna anomalia</span>
            </SectionActionButton>
            <SectionActionButton
              onClick={() =>
                onValidate?.({
                  targetType: "EXTRACTED_ITEM",
                  targetId: itemId,
                  decision: "REJECTED",
                })
              }
            >
              <span>Rigetta</span>
            </SectionActionButton>
          </div>
        </ProductSectionCard>
      ) : null}
    </div>
  );
}

/**
 * Right side panel used for the selected extracted item.
 *
 * The panel is intentionally controlled by ProductsTab state instead of global route state because
 * selection is local, transient and should reset naturally when filters/tender data change.
 */
function ProductDetailSidePanel({
  open,
  item,
  requiresExplicitCorrection,
  onClose,
  onValidate,
  onValidateProductMatch,
  onUseQuotationLink,
  onEdit,
  onDelete,
  onOpenProductDetails,
  onOpenManualSearch,
  manualSearchOpen,
  manualSearchContent,
  onCloseManualSearch,
  onOpenEvidence,
  evidence,
  evidenceLoading,
  evidenceOpen,
  onCloseEvidence,
  readOnly = false,
  isDev,
}: {
  open: boolean;
  item: ExtractedItemView | null;
  // Questo valore distingue una vera correzione dal solo stato CORRECTED restituito dopo la ricerca manuale.
  requiresExplicitCorrection: boolean;
  onClose: () => void;
  onValidate?: (params: any) => Promise<boolean | void> | boolean | void;
  onValidateProductMatch?: (params: any) => void;
  onUseQuotationLink?: (params: { itemId: string; candidate: any; kind: "best" | "substitute" }) => void;
  onEdit?: (item: ExtractedItemView) => void;
  onDelete?: (item: ExtractedItemView) => void;
  onOpenProductDetails?: (candidate: any) => void;
  onOpenManualSearch?: () => void;
  manualSearchOpen: boolean;
  manualSearchContent?: React.ReactNode;
  onCloseManualSearch: () => void;
  onOpenEvidence?: (chunkId: string) => void;
  evidence: MepaEvidenceDetail["evidence"] | null;
  evidenceLoading: boolean;
  evidenceOpen: boolean;
  onCloseEvidence: () => void;
  readOnly?: boolean;
  isDev: boolean;
}) {
  const normalized = String(item?.validationStatus ?? "AI_PROPOSED").toUpperCase();
  const isValidated = normalized === "VALIDATED";
  const isCorrected = normalized === "CORRECTED";
  const isRejected = normalized === "REJECTED";
  // Gli stati terminali chiudono la review della riga, ma non impediscono mai la navigazione del drawer.
  const isTerminalReview = isValidated || isCorrected || isRejected;
  const isServiceRow = item ? isServiceOrSolutionRequirementRow(item) : false;
  const reviewGuidanceCanPin = !readOnly && !requiresExplicitCorrection && !isTerminalReview;
  const [reviewGuidancePinned, setReviewGuidancePinned] = useState(true);
  const currentReviewItemId = item ? String(item._id ?? extractedItemId(item)) : "";

  // Ogni nuova riga da revisionare riparte con la guida pinned: l'utente può sbloccarla liberamente.
  useEffect(() => {
    setReviewGuidancePinned(true);
  }, [currentReviewItemId, open]);

  /**
   * Il dettaglio è sempre consultabile e chiudibile. Il vincolo resta esclusivamente
   * sulla creazione della quotazione, non sulla navigazione dell'utente nel workspace.
   */
  const handleClose = () => {
    onClose();
  };

  // La decisione esplicita di review rimane distinta dal futuro feedback 👍/👎 sul sistema AI.
  const handleValidationDecision = async (decision: "VALIDATED" | "NEEDS_REVIEW" | "REJECTED") => {
    if (!onValidate || !item) return;
    const validationResult = await onValidate({
      targetType: "EXTRACTED_ITEM",
      targetId: String(item._id ?? extractedItemId(item)),
      decision,
    });
    if (validationResult === false) return;
    // Una validazione positiva completa la micro-attività e riporta l'utente alla lista.
    if (decision === "VALIDATED") onClose();
  };

  const reviewPresentation = readOnly
    ? { label: "Sola lettura", className: "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/40 dark:text-blue-200 dark:ring-blue-800" }
    : requiresExplicitCorrection
      ? { label: "Correzione richiesta", className: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-800" }
      : isRejected
        ? { label: "Esclusa", className: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-200 dark:ring-neutral-700" }
        : isValidated
          ? { label: "Validata", className: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-800" }
          : isCorrected
            ? { label: "Corretta", className: "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/40 dark:text-sky-200 dark:ring-sky-800" }
            : { label: "Da validare", className: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-800" };

  const reviewGuidance = readOnly
    ? "La riga è consultabile; il lavoro operativo prosegue nel modulo Quotazioni."
    : requiresExplicitCorrection
      ? "La selezione manuale è stata salvata. Completa la correzione quando vuoi; puoi chiudere il dettaglio e tornarci in seguito."
      : isRejected
        ? "La riga è stata esclusa dalla futura quotazione. Puoi riaprire la revisione se necessario."
        : isTerminalReview
          ? "La revisione della riga è completa. Puoi correggerla oppure riaprire la revisione."
          : isServiceRow
            ? "Controlla requisiti e perimetro del servizio, poi scegli Valida riga oppure Correggi. Il dettaglio può essere chiuso in qualsiasi momento."
            : "Controlla la proposta e scegli Valida riga oppure Correggi. Il dettaglio può essere chiuso in qualsiasi momento.";

  const footer = item && !readOnly ? (
    <div className="flex items-center justify-end rounded-b-xl border-t border-neutral-200/70 bg-white/95 p-3 backdrop-blur dark:border-neutral-800/70 dark:bg-neutral-950/95">
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
        <>
            {requiresExplicitCorrection ? (
              <FDButton
                color="warning"
                variant="soft"
                radius="full"
                size="sm"
                className="text-[11px]"
                onClick={() => onEdit?.(item)}
                icon={<FiAlertTriangle className="h-3.5 w-3.5" />}
              >
                Completa correzione
              </FDButton>
            ) : (
              <FDButton
                variant="outline"
                color="neutral"
                radius="full"
                size="sm"
                className="text-[11px]"
                onClick={() => onEdit?.(item)}
              >
                Correggi riga
              </FDButton>
            )}

            {!requiresExplicitCorrection && !isTerminalReview ? (
              <FDButton
                color="success"
                variant="solid"
                radius="full"
                size="sm"
                className="text-[11px]"
                icon={<FiCheckCircle className="h-3.5 w-3.5" />}
                onClick={() => void handleValidationDecision("VALIDATED")}
              >
                Valida riga
              </FDButton>
            ) : null}

            {!requiresExplicitCorrection && isTerminalReview ? (
              <FDButton
                variant="ghost"
                color="neutral"
                radius="full"
                size="sm"
                className="text-[11px]"
                onClick={() => void handleValidationDecision("NEEDS_REVIEW")}
              >
                Riapri revisione
              </FDButton>
            ) : null}

            <FDIconButton
              variant="outline"
              size="small"
              rounded="full"
              ariaLabel="Elimina riga"
              dataTooltipId="general-mepa-ai-tooltip"
              dataTooltipContent="Elimina riga"
              className="border-red-200 !text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:!text-red-300 dark:hover:bg-red-950/30"
              icon={<FiTrash2 className="h-3.5 w-3.5" />}
              onClick={() => onDelete?.(item)}
            />
        </>
      </div>
    </div>
  ) : null;

  return (
    <AnimatePresence>
      {open && item ? (
        <>
          <FDBackdrop onClick={handleClose} />
          <div className="fixed inset-0 z-20 flex justify-end pointer-events-none" aria-modal="true" role="dialog">
            <div
              className={`relative ml-auto h-full w-full pointer-events-none transition-[max-width] duration-300 ease-[cubic-bezier(0.22,0.61,0.36,1)] ${manualSearchOpen || evidenceOpen ? "max-w-6xl" : "max-w-xl lg:max-w-2xl 2xl:max-w-3xl"
                }`}
            >
              <div className="absolute inset-y-0 right-0 z-20 w-full pointer-events-auto">
                <SidePanelShell
                  title={isServiceRow ? "Dettaglio servizio / soluzione" : "Dettaglio riga e proposta catalogo"}
                  onClose={handleClose}
                  animateVariant="visible"
                  contentState="front"
                  footer={footer}
                >
                  <div className="space-y-3">
                    <div
                      className={
                        reviewGuidanceCanPin && reviewGuidancePinned
                          ? "sticky top-0 z-20 -mx-1 rounded-2xl bg-white/90 p-1 shadow-sm backdrop-blur dark:bg-neutral-950/90"
                          : ""
                      }
                    >
                      <FDBox
                        variant="soft"
                        radius="xl"
                        pad="sm"
                        color={readOnly ? "info" : requiresExplicitCorrection || !isTerminalReview ? "warning" : "success"}
                        className="border border-current/10"
                      >
                        <div className="flex items-start gap-3">
                          <span className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                            readOnly
                              ? "bg-blue-500"
                              : requiresExplicitCorrection || !isTerminalReview
                                ? "bg-amber-500"
                                : "bg-emerald-500"
                          }`} />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold">{reviewPresentation.label}</p>
                            <p className="mt-1 text-[11px] leading-5 opacity-80">{reviewGuidance}</p>
                          </div>
                          {reviewGuidanceCanPin ? (
                            <FDIconButton
                              variant="text"
                              size="small"
                              rounded="full"
                              ariaLabel={reviewGuidancePinned ? "Sblocca guida revisione" : "Mantieni guida revisione visibile"}
                              dataTooltipId="general-mepa-ai-tooltip"
                              dataTooltipContent={reviewGuidancePinned ? "Sblocca guida durante lo scroll" : "Mantieni guida visibile durante lo scroll"}
                              className="shrink-0 !text-amber-700 hover:bg-amber-100/70 dark:!text-amber-200 dark:hover:bg-amber-900/30"
                              icon={reviewGuidancePinned ? <BsPinAngleFill className="h-3.5 w-3.5" /> : <BsPinAngle className="h-3.5 w-3.5" />}
                              onClick={() => setReviewGuidancePinned((current) => !current)}
                            />
                          ) : null}
                        </div>
                      </FDBox>
                    </div>
                    <ExtractedItemCard
                      item={item}
                      onValidate={onValidate}
                      onValidateProductMatch={onValidateProductMatch}
                      onUseQuotationLink={onUseQuotationLink}
                      onEdit={() => onEdit?.(item)}
                      onOpenProductDetails={onOpenProductDetails}
                      onOpenManualSearch={onOpenManualSearch}
                      onOpenEvidence={onOpenEvidence}
                      hideInlineActions
                      isDev={isDev}
                    />
                  </div>
                </SidePanelShell>
              </div>

              <AnimatePresence>
                {manualSearchOpen ? (
                  <div className="absolute inset-y-0 right-0 z-30 w-[90%] pointer-events-auto">
                    <SidePanelShell
                      title="Ricerca manuale e staging prodotti"
                      animateVariant="visible"
                      contentState="front"
                      onClose={onCloseManualSearch}
                      bodyScrollable={false}
                      bodyClassName="bg-neutral-100/70 dark:bg-neutral-950/75"
                    >
                      {manualSearchContent}
                    </SidePanelShell>
                  </div>
                ) : null}
              </AnimatePresence>

              <AnimatePresence>
                {evidenceOpen ? (
                  <div className="absolute inset-y-0 right-0 z-30 w-[90%] pointer-events-auto">
                    <SidePanelShell
                      title="Fonte documentale della gara"
                      animateVariant="visible"
                      contentState="front"
                      onClose={onCloseEvidence}
                      bodyClassName="bg-neutral-100/70 dark:bg-neutral-950/75"
                    >
                      <EvidenceViewerContent evidence={evidence} loading={evidenceLoading} />
                    </SidePanelShell>
                  </div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
        </>
      ) : null}
    </AnimatePresence>
  );
}

/**
 * Extracts only primitive diagnostic fields from potentially large AI payloads.
 *
 * This prevents expensive JSON.stringify calls in normal render paths and keeps diagnostics safe
 * for browsers with limited memory or narrow screens.
 */
function collectPrimitiveDiagnostics(label: string, payload: any) {
  if (!payload || typeof payload !== "object") return [];
  return Object.entries(payload)
    .filter(([, value]) => ["string", "number", "boolean"].includes(typeof value) || value == null)
    .slice(0, 8)
    .map(([key, value]) => ({
      label: `${label}.${key}`,
      value: value == null ? "n.d." : String(value),
    }));
}

/**
 * Compact, render-safe diagnostics for product AI actions.
 *
 * The previous implementation rendered raw JSON payloads in the UI. That is
 * useful while debugging, but large agent responses can create heavy strings,
 * slow reconciliation and poor mobile readability. This component exposes the
 * operational signals that matter to the buyer/IT workflow without forcing the
 * browser to stringify potentially large nested payloads on every render.
 */
const ProductDiagnosticsSummary = React.memo(function ProductDiagnosticsSummary({
  productBatchResult,
  productAgentsPipelineResult,
}: {
  productBatchResult?: MepaProductMatchingBatchResult | null;
  productAgentsPipelineResult?: MepaProductAgentsPipelineResult | null;
}) {
  // Memoized diagnostics projection: only recompute when backend result references change.
  const rows = useMemo(
    () => [
      ...collectPrimitiveDiagnostics("matching", productBatchResult),
      ...collectPrimitiveDiagnostics("pipeline", productAgentsPipelineResult),
    ],
    [productBatchResult, productAgentsPipelineResult]
  );

  if (!rows.length) return null;

  return (
    <div className="mt-4 grid grid-cols-1 gap-2 rounded-2xl bg-slate-50 p-4 text-xs text-slate-600 dark:bg-neutral-950 dark:text-neutral-300 sm:grid-cols-2 xl:grid-cols-4">
      {rows.map((row) => (
        <div
          key={row.label}
          className="rounded-2xl border border-slate-200 bg-white px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900"
        >
          <p className="font-bold uppercase tracking-[0.12em] text-slate-400">{row.label}</p>
          <p className="mt-1 break-words font-semibold text-slate-700 dark:text-neutral-100">
            {row.value}
          </p>
        </div>
      ))}
    </div>
  );
});

/**
 * Main products workspace tab.
 *
 * State ownership model:
 * - Controller props: persistent read models and mutations (items, candidates, matching results).
 * - Local useState: temporary UI state only (filters, selected row, drawers, diagnostics).
 * - useMemo/useDeferredValue: derived views for large lists, designed to keep typing/filtering fluid.
 */
export const ProductsTab = React.memo(function ProductsTab(props: {
  isDev: boolean;
  readOnly?: boolean;
  tenderId?: string | null;
  quotationBridge?: MepaTenderQuotationBridge | null;
  extractedItems: ExtractedItemView[];
  productQuery: string;
  setProductQuery: (value: string) => void;
  candidates: MepaAiProductCandidate[];
  productSearchMeta: Partial<MepaProductSearchResponseData>;
  productBatchResult?: MepaProductMatchingBatchResult | null;
  productAgentsPipelineResult?: MepaProductAgentsPipelineResult | null;
  onMatchProducts: () => void;
  searchCatalogCandidates?: (params: {
    description: string;
    includeIcecat?: boolean;
    limit?: number;
    abortControllerRef?: React.MutableRefObject<AbortController | null>;
  }) => Promise<MepaProductSearchResponseData>;
  onRunProductMatchingBatch?: () => void;
  onRunProductAgentsPipeline?: () => void;
  onLoadProducts: () => void;
  onValidate?: (params: any) => Promise<boolean | void> | boolean | void;
  // Il valore booleano consente al chiamante di aggiornare l'handoff soltanto
  // quando la modifica della riga è stata realmente salvata.
  onUpdateItem?: (
    itemId: string,
    patch: Record<string, unknown>,
    options?: { successMessage?: string }
  ) => Promise<boolean | void> | boolean | void;
  onCreateManualItem?: (item: Record<string, unknown>) => Promise<void> | void;
  onDeleteItem?: (itemId: string) => Promise<void> | void;
  // USE_TEXT_REQUEST governa il passaggio esplicito da prodotto a richiesta descrittiva.
  onValidateProductMatch?: (params: { itemId: string; action: "VALIDATE_BEST_MATCH" | "VALIDATE_SUBSTITUTE" | "REJECT" | "NEEDS_REVIEW" | "USE_TEXT_REQUEST" | "MANUAL_OVERRIDE"; selectedCandidateRef?: string | null; manualProduct?: Record<string, unknown> | null; reason?: string | null }) => Promise<void> | void | boolean;
  /**
   * Compatibilità temporanea con la branch frontend mergiata.
   *
   * Questa callback NON viene più usata da ProductsTab perché il backend attuale
   * non espone la route PATCH /items/:itemId/quotation-links. La lasciamo nel tipo
   * solo per non rompere subito eventuali parent component durante il porting:
   * il collegamento passa dalla validazione del prodotto e dall'handoff governato dal backend.
   */
  onSaveQuotationLinks?: (itemId: string, links: MepaQuotationLinkInput[], options?: { silent?: boolean }) => Promise<{ ok: boolean; error?: any } | void> | { ok: boolean; error?: any } | void;
  loading: string | null;
}) {
  const {
    extractedItems,
    candidates,
    productSearchMeta,
    searchCatalogCandidates,
    onValidateProductMatch,
    onDeleteItem,
    loading: currentLoading,
  } = props;
  const readOnly = Boolean(props.readOnly);

  // UI-only filters. They never mutate backend state; they only change the local read model projection.
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [matchFilter, setMatchFilter] = useState("ALL");
  const [lotFilter, setLotFilter] = useState("ALL");
  // Free-text search is deferred below to avoid blocking keystrokes when many rows are present.
  const [search, setSearch] = useState("");
  // Selected row id drives the side panel and is auto-repaired when filters hide the previous row.
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  // Detail panel is local workspace state: it should not survive a natural remount/change of tender.
  const [detailPanelOpen, setDetailPanelOpen] = useState(false);
  // Local product evidence panel is scoped to the product drawer only.
  const [selectedEvidence, setSelectedEvidence] = useState<MepaEvidenceDetail["evidence"] | null>(null);
  const [selectedEvidenceChunkId, setSelectedEvidenceChunkId] = useState<string | null>(null);
  const [evidenceLoading, setEvidenceLoading] = useState(false);
  const productEvidenceAbortController = useRef<AbortController | null>(null);
  const productEvidenceRequestId = useRef(0);
  // ProductDetailsReporting is loaded only when a concrete catalog product id is available.
  const [selectedProductDetailsId, setSelectedProductDetailsId] = useState<string | null>(null);
  // Runtime ref, not state: aborting an in-flight product-details request must not trigger a render.
  const productDetailsAbortController = useRef<AbortController | null>(null);
  // Modal state for controlled edit/create flows. Null means the dialog is fully unmounted.
  const [editingItem, setEditingItem] = useState<ExtractedItemView | null>(null);
  // Manual create/search drawers are opt-in tools; keeping them closed avoids mounting heavy UI by default.
  const [manualCreateOpen, setManualCreateOpen] = useState(false);
  // Manual search is separate from create: search validates against catalog, create adds a missing tender row.
  const [manualSearchOpen, setManualSearchOpen] = useState(false);
  // Contextual manual search panel for business users: local RAG query + manual staging.
  const [contextualManualSearchOpen, setContextualManualSearchOpen] = useState(false);
  const [contextualManualSearchQuery, setContextualManualSearchQuery] = useState("");
  const [contextualManualSearchResults, setContextualManualSearchResults] = useState<MepaAiProductCandidate[]>([]);
  const [contextualManualSearchMeta, setContextualManualSearchMeta] = useState<Partial<MepaProductSearchResponseData>>({});
  const [contextualManualSearchLoading, setContextualManualSearchLoading] = useState(false);
  const [contextualManualSelections, setContextualManualSelections] = useState<ManualProductSelectionDraft[]>([]);
  const [confirmedManualSelectionsByItemId, setConfirmedManualSelectionsByItemId] = useState<Record<string, ManualProductSelectionDraft[]>>({});
  // L'insieme conserva le righe che hanno ricevuto una nuova scelta manuale ma non una correzione esplicita successiva.
  const [itemsAwaitingExplicitCorrection, setItemsAwaitingExplicitCorrection] = useState<Set<string>>(() => new Set());
  const contextualManualSearchAbortController = useRef<AbortController | null>(null);
  const contextualManualSearchRequestId = useRef(0);

  /*
   * Quando la quotazione viene collegata, chiudiamo gli strumenti di modifica
   * eventualmente rimasti aperti. Le righe e i loro dettagli restano visibili,
   * ma da questo momento il lavoro operativo prosegue soltanto in Quotazioni.
   */
  useEffect(() => {
    if (!readOnly) return;
    setEditingItem(null);
    setManualCreateOpen(false);
    setManualSearchOpen(false);
    setContextualManualSearchOpen(false);
  }, [readOnly]);
  // Diagnostics are hidden by default because they are useful for IT/debug but secondary for buyers.
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  // Progressive render window. Prevents large tenders from mounting every row at once.
  const [visibleLimit, setVisibleLimit] = useState(PRODUCT_ROWS_INITIAL_LIMIT);
  // React 18 scheduling: keeps input responsive while the expensive filtered list catches up.
  const deferredSearch = useDeferredValue(search);

  // KPI counters are derived from the controller read model and recalculated only when items change.
  const stats = useMemo(() => getProductReviewStats(extractedItems), [extractedItems]);
  const serviceOnlyReview = stats.total > 0 && stats.serviceRows === stats.total;
  const solutionBundleReview = useMemo(
    () => extractedItems.some((item) => isBundleAwareRow(item)),
    [extractedItems]
  );
  const solutionReview = serviceOnlyReview || solutionBundleReview;
  const bundleComponentRows = useMemo(
    () => extractedItems.filter((item) => isCatalogComponentRow(item) || isManualComponentRow(item)).length,
    [extractedItems]
  );
  const boardTitle = solutionReview
    ? "Revisione servizi, soluzioni e componenti"
    : "Revisione prodotti gara";
  const boardDescription = solutionReview
    ? "La gara contiene bundle di soluzione, servizi, software, manutenzione o installazione: valida la voce padre e associa a catalogo solo i componenti realmente atomici."
    : "Analizza le righe estratte dai documenti, verifica se esiste un prodotto consigliato e valida solo gli elementi realmente utilizzabili per la futura quotazione.";
  const mainRowsLabel = solutionReview ? "Voci soluzione" : "Righe fornitura";
  const mainPanelLabel = solutionReview
    ? "Soluzioni e componenti da validare"
    : "Righe fornitura da revisionare";
  const linkedRequirementsLabel = solutionReview
    ? "Requisiti collegati"
    : "Specifiche collegate";
  const noMatchLabel = solutionReview ? "Catalogo n/a" : "Senza match";
  const mainRowsValue = solutionReview ? stats.serviceRows : stats.total;
  const linkedRequirementsValue = stats.linkedTechnicalRequirements;
  const catalogNotApplicableValue = solutionReview ? stats.serviceRows : stats.noMatch;
  /**
   * Dopo il merge manteniamo un solo criterio per il pulsante pipeline:
   * serve la callback, la vista dev e nessuna pipeline prodotti gia' in corso.
   */
  const canRunProductPipeline = Boolean(
    props.isDev &&
    props.onRunProductAgentsPipeline &&
    props.loading !== "product-agents-pipeline" &&
    props.loading !== "product-pipeline" &&
    (props.tenderId || stats.rawTotal > 0 || stats.total > 0)
  );
  const linkedTechnicalRequirementPreviews = useMemo(
    () => getLinkedTechnicalRequirementPreviews(extractedItems, 8),
    [extractedItems]
  );

  // Derived filter options are memoized because they scan all extracted rows.
  const lots = useMemo(() => getProductLots(extractedItems), [extractedItems]);
  const statusOptions = useMemo(
    () => [
      { value: "ALL", label: "Tutti" },
      { value: "PENDING_REVIEW", label: "Da lavorare" },
      { value: "VALIDATED", label: "Validate" },
      { value: "CORRECTED", label: "Corrette" },
      { value: "REJECTED", label: "Escluse" },
    ],
    []
  );
  const matchOptions = useMemo(
    () => [
      { value: "ALL", label: "Tutti" },
      { value: "READY", label: "Prodotto trovato" },
      { value: "BUYER_REVIEW", label: "Associazione proposta" },
      { value: "NO_MATCH", label: solutionReview ? "Non catalogabile" : "Senza match" },
      { value: "MANUAL", label: "Validati" },
    ],
    [solutionReview]
  );
  // Il filtro lotto ha valore solo quando la gara espone piu di un lotto reale.
  const showLotFilter = lots.length > 1;
  const lotOptions = useMemo(
    () => [{ value: "ALL", label: "Tutti" }, ...lots.map((lot) => ({ value: lot, label: lot }))],
    [lots]
  );

  // Se cambia la gara o il read-model e il lotto selezionato non e piu discriminante,
  // torniamo al perimetro completo per evitare un filtro invisibile.
  useEffect(() => {
    if (lotFilter === "ALL") return;
    if (!showLotFilter || !lots.includes(lotFilter)) setLotFilter("ALL");
  }, [lotFilter, lots, showLotFilter]);

  /**
   * Dopo il merge usiamo gli id mancanti del bridge per evidenziare subito
   * quali righe non sono ancora pronte per l'handoff verso Quotazioni.
   */
  const missingQuotationLinkIds = useMemo(
    () => new Set((props.quotationBridge?.missingItemIds ?? []).map((value) => String(value))),
    [props.quotationBridge?.missingItemIds],
  );
  // Main projected list: all status/match/lot/search filtering lives here, away from JSX.
  const filteredItems = useMemo(
    () =>
      filterProductReviewItems(extractedItems, {
        statusFilter,
        matchFilter,
        lotFilter,
        search: deferredSearch,
      }),
    [extractedItems, deferredSearch, statusFilter, matchFilter, lotFilter]
  );

  const reviewEntries = useMemo(
    () => buildProductReviewListEntries(extractedItems, filteredItems),
    [extractedItems, filteredItems]
  );

  // Reset progressive rendering when the user changes the result set; otherwise a previous large limit
  // could keep rendering too many rows after narrowing filters on mobile/low-power devices.
  useEffect(() => {
    setVisibleLimit(PRODUCT_ROWS_INITIAL_LIMIT);
  }, [deferredSearch, extractedItems.length, lotFilter, matchFilter, statusFilter]);

  /**
   * Quando cambia gara azzeriamo la memoria locale della sessione.
   *
   * Questo stato serve solo per rendere immediato il feedback visivo dopo
   * un salvataggio manuale nella UI corrente e non deve contaminare la gara
   * successiva.
   */
  useEffect(() => {
    // Le conferme manuali appartengono alla singola gara e non devono bloccare righe di una gara diversa.
    setConfirmedManualSelectionsByItemId({});
    // Anche gli obblighi di correzione locali vengono azzerati quando cambia la gara corrente.
    setItemsAwaitingExplicitCorrection(new Set());
  }, [props.tenderId]);

  /**
   * Dopo il merge la board puo' contenere sia righe singole sia bundle.
   * Limitiamo quindi gli entry finali realmente renderizzati, non la lista grezza.
   */
  const visibleEntries = useMemo(
    () => reviewEntries.slice(0, visibleLimit),
    [reviewEntries, visibleLimit]
  );

  /**
   * Il pannello dettaglio lavora sempre su righe concrete.
   * Se una card visibile e' un bundle, qui la traduciamo nelle sue righe reali.
   */
  const visibleSelectableRows = useMemo(
    () => visibleEntries.flatMap((entry) => selectedRowsFromEntry(entry)),
    [visibleEntries]
  );

  // Controls the progressive "show more" CTA without forcing virtualization dependency in this phase.
  const hasMoreRows = visibleEntries.length < reviewEntries.length;

  // Selection self-healing: if filters remove the selected row, move to the first selectable row.
  useEffect(() => {
    if (!visibleSelectableRows.length) {
      setSelectedItemId(null);
      return;
    }
    if (!selectedItemId || !visibleSelectableRows.some((row) => row.rowId === selectedItemId)) {
      setSelectedItemId(visibleSelectableRows[0].rowId);
    }
  }, [visibleSelectableRows, selectedItemId]);

  // Selected item is derived from the mounted review entries, never duplicated in state.
  const selectedItem = useMemo(
    () =>
      visibleSelectableRows.find((row) => row.rowId === selectedItemId)?.item ??
      visibleSelectableRows[0]?.item ??
      null,
    [visibleSelectableRows, selectedItemId]
  );
  const evidenceOpen = Boolean(selectedEvidenceChunkId);

  const closeProductEvidence = useCallback(() => {
    productEvidenceRequestId.current += 1;
    productEvidenceAbortController.current?.abort();
    productEvidenceAbortController.current = null;
    setEvidenceLoading(false);
    setSelectedEvidence(null);
    setSelectedEvidenceChunkId(null);
  }, []);

  const closeContextualManualSearch = useCallback(() => {
    contextualManualSearchRequestId.current += 1;
    contextualManualSearchAbortController.current?.abort();
    contextualManualSearchAbortController.current = null;
    setContextualManualSearchLoading(false);
    setContextualManualSearchOpen(false);
  }, []);

  // Stable callback passed to memoized row cards.
  const handleSelectProductRow = useCallback(
    (rowId: string) => {
      closeProductEvidence();
      closeContextualManualSearch();
      setSelectedItemId(rowId);
      setDetailPanelOpen(true);
    },
    [closeProductEvidence, closeContextualManualSearch]
  );

  const closeDetailPanel = useCallback(() => {
    closeProductEvidence();
    closeContextualManualSearch();
    setDetailPanelOpen(false);
  }, [closeProductEvidence, closeContextualManualSearch]);

  const openProductEvidence = useCallback(
    async (chunkId: string) => {
      const normalizedChunkId = String(chunkId ?? "").trim();
      if (!normalizedChunkId || !props.tenderId) return;
      if (!evidenceLoading && normalizedChunkId === selectedEvidenceChunkId && selectedEvidence)
        return;

      productEvidenceRequestId.current += 1;
      const requestId = productEvidenceRequestId.current;

      productEvidenceAbortController.current?.abort();
      productEvidenceAbortController.current = new AbortController();

      setSelectedEvidence(null);
      setSelectedEvidenceChunkId(normalizedChunkId);
      setEvidenceLoading(true);

      try {
        const res = await getMepaEvidence({
          abortController: productEvidenceAbortController,
          tenderId: props.tenderId,
          chunkId: normalizedChunkId,
        });

        if (productEvidenceRequestId.current !== requestId) return;

        const nextEvidence = res?.data?.evidence ?? null;
        if (!nextEvidence) {
          enqueueSnackbar("Evidenza documentale non disponibile.", { variant: "warning" });
          setSelectedEvidenceChunkId(null);
          return;
        }

        setSelectedEvidence(nextEvidence);
      } catch (error: any) {
        if (productEvidenceRequestId.current !== requestId || error?.name === "AbortError") return;
        console.error(error);
        enqueueSnackbar("Non riesco ad aprire l'evidenza documentale.", { variant: "warning" });
        setSelectedEvidence(null);
        setSelectedEvidenceChunkId(null);
      } finally {
        if (productEvidenceRequestId.current === requestId) {
          setEvidenceLoading(false);
        }
      }
    },
    [evidenceLoading, props.tenderId, selectedEvidence, selectedEvidenceChunkId]
  );

  // Opens the full catalog product sheet only after validating that a product id exists.
  const openProductDetailsSheet = useCallback((candidate: any) => {
    const productId = productCandidateProductDetailsId(candidate);
    if (!productId) {
      enqueueSnackbar("Scheda prodotto non disponibile: identificativo prodotto mancante.", {
        variant: "warning",
      });
      return;
    }
    setSelectedProductDetailsId(productId);
  }, []);

  // Closing the product sheet also aborts any in-flight details request to avoid stale updates.
  const closeProductDetailsSheet = useCallback(() => {
    productDetailsAbortController.current?.abort();
    productDetailsAbortController.current = null;
    setSelectedProductDetailsId(null);
  }, []);

  const runContextualManualSearch = useCallback(
    async (forcedQuery?: string) => {
      const description = String(forcedQuery ?? contextualManualSearchQuery).trim();
      if (!description) {
        setContextualManualSearchResults([]);
        setContextualManualSearchMeta({});
        return;
      }

      if (!searchCatalogCandidates) {
        enqueueSnackbar("Ricerca catalogo contestuale non disponibile.", { variant: "warning" });
        return;
      }

      contextualManualSearchRequestId.current += 1;
      const requestId = contextualManualSearchRequestId.current;
      contextualManualSearchAbortController.current?.abort();
      contextualManualSearchAbortController.current = new AbortController();
      setContextualManualSearchLoading(true);

      try {
        const response = await searchCatalogCandidates({
          description,
          includeIcecat: true,
          limit: 12,
          abortControllerRef: contextualManualSearchAbortController,
        });
        if (contextualManualSearchRequestId.current !== requestId) return;
        setContextualManualSearchResults(response?.candidates ?? []);
        setContextualManualSearchMeta(response ?? {});
      } catch (error: any) {
        if (contextualManualSearchRequestId.current !== requestId || error?.name === "AbortError")
          return;
        console.error(error);
        enqueueSnackbar("Non riesco a completare la ricerca manuale contestuale.", {
          variant: "warning",
        });
        setContextualManualSearchResults([]);
        setContextualManualSearchMeta({});
      } finally {
        if (contextualManualSearchRequestId.current === requestId) {
          setContextualManualSearchLoading(false);
        }
      }
    },
    [contextualManualSearchQuery, searchCatalogCandidates]
  );

  const openContextualManualSearch = useCallback((item: ExtractedItemView) => {
    closeProductEvidence();
    const itemId = String(item._id ?? extractedItemId(item));
    const nextQuery = extractedItemTitle(item);
    setContextualManualSelections(restoreManualSelectionDrafts(item, confirmedManualSelectionsByItemId[itemId]));
    setContextualManualSearchQuery(nextQuery);
    setContextualManualSearchResults([]);
    setContextualManualSearchMeta({});
    setContextualManualSearchOpen(true);
    void runContextualManualSearch(nextQuery);
  }, [closeProductEvidence, confirmedManualSelectionsByItemId, runContextualManualSearch]);

  const toggleContextualCandidate = useCallback(
    (candidate: MepaAiProductCandidate) => {
      if (!selectedItem) return;
      setContextualManualSelections((current) => {
        const draft = createManualSelectionDraft(candidate, selectedItem);
        const exists = current.some((selection) => selection.key === draft.key);
        const nextSelections = exists
          ? current.filter((selection) => selection.key !== draft.key)
          : [...current, draft];
        return normalizeManualSelectionDrafts(nextSelections);
      });
    },
    [selectedItem]
  );

  const removeContextualManualSelection = useCallback((key: string) => {
    setContextualManualSelections((current) =>
      normalizeManualSelectionDrafts(current.filter((selection) => selection.key !== key))
    );
  }, []);

  const setContextualManualSelectionPrimary = useCallback((key: string) => {
    setContextualManualSelections((current) =>
      normalizeManualSelectionDrafts(
        current.map<ManualProductSelectionDraft>((selection) =>
          cloneManualSelectionDraft(selection, {
            isPrimary: selection.key === key,
            primarySource: selection.key === key ? "explicit" : "auto",
          })
        )
      )
    );
  }, []);

  const changeContextualManualQuantity = useCallback((key: string, value: string) => {
    setContextualManualSelections((current) => current.map<ManualProductSelectionDraft>((selection) => (
      selection.key === key ? cloneManualSelectionDraft(selection, { quantity: value }) : cloneManualSelectionDraft(selection)
    )));
  }, []);

  const handleUseQuotationLink = useCallback(
    async ({
      itemId,
      candidate,
      kind,
    }: {
      itemId: string;
      candidate: any;
      kind: "best" | "substitute";
    }) => {
      const normalizedItemId = String(itemId ?? "").trim();

      if (!normalizedItemId || !onValidateProductMatch) return;

      /**
       * Il backend corrente non salva più `quotationLinks` locali sulla singola riga.
       *
       * La quotazione reale viene costruita dalla preview/handoff governata dal backend,
       * usando lo stato validato/corretto della riga e il prodotto selezionato dal match.
       * Per questo qui confermiamo solo il match prodotto: non chiamiamo endpoint
       * `/quotation-links`, perché nella logica backend attuale quella route non esiste.
       */
      const saveResult = await onValidateProductMatch({
        itemId: normalizedItemId,
        action: kind === "best" ? "VALIDATE_BEST_MATCH" : "VALIDATE_SUBSTITUTE",
        selectedCandidateRef: productCandidateRef(candidate) || null,
        reason:
          kind === "best"
            ? "Prodotto AI validato per la futura quotazione"
            : "Sostituto validato per la futura quotazione",
      });

      if (saveResult === false) return;

      enqueueSnackbar("Prodotto confermato per la futura quotazione.", {
        // L'avviso può essere rimosso subito e resta sopra i comandi di correzione.
        ...dismissibleMepaSnackbarOptions("success"),
      });
    },
    [onValidateProductMatch],
  );

  const confirmContextualManualSelections = useCallback(async () => {
    if (!selectedItem) return;

    const itemId = String(selectedItem._id ?? extractedItemId(selectedItem));
    const hasManualProducts = contextualManualSelections.length > 0;

    if (!onValidateProductMatch) {
      enqueueSnackbar("Salvataggio del prodotto manuale non disponibile in questa vista.", {
        variant: "warning",
      });
      return;
    }

    try {
      if (!hasManualProducts) {
        // La selezione vuota non è un errore: comunica al backend che il vecchio
        // prodotto deve essere rimosso e che la riga è stata revisionata come testo.
        const saveResult = await onValidateProductMatch({
          itemId,
          action: "USE_TEXT_REQUEST",
          selectedCandidateRef: null,
          manualProduct: null,
          reason: "Riga confermata senza prodotto per richiesta descrittiva",
        });

        // Se il backend non salva la scelta, manteniamo aperto il pannello per permettere il retry.
        if (saveResult === false) return;

        // Memorizziamo localmente la selezione vuota per non riproporre il vecchio prodotto.
        setConfirmedManualSelectionsByItemId((current) => ({
          ...current,
          [itemId]: [],
        }));
        // Il salvataggio della richiesta descrittiva è riuscito: da ora la riga richiede una correzione esplicita.
        setItemsAwaitingExplicitCorrection((current) => new Set(current).add(itemId));
        enqueueSnackbar("Richiesta descrittiva confermata per la futura quotazione.", {
          // La conferma locale non deve coprire il pulsante di correzione sottostante.
          ...dismissibleMepaSnackbarOptions("success"),
        });
        closeContextualManualSearch();
        return;
      }

      if (hasManualProducts && onValidateProductMatch) {
        const payload = buildManualOverridePayload(contextualManualSelections);

        if (!payload) {
          enqueueSnackbar("La selezione manuale richiede almeno un prodotto con quantità valida.", {
            variant: "warning",
          });
          return;
        }

        /**
         * I prodotti manuali vengono salvati come override del match prodotto.
         *
         * Anche in questo caso non salviamo `quotationLinks` locali: il backend userà
         * lo stato della riga e il match governato per costruire l'handoff finale verso
         * Quotazioni.
         */
        const saveResult = await onValidateProductMatch({
          itemId,
          action: "MANUAL_OVERRIDE",
          selectedCandidateRef: payload.selectedCandidateRef,
          manualProduct: payload.manualProduct,
          reason:
            payload.manualProduct.selectedProducts?.length > 1
              ? "Override manuale multi-prodotto da ricerca contestuale"
              : "Override manuale da ricerca contestuale",
        });

        if (saveResult === false) return;
      }

      setConfirmedManualSelectionsByItemId((current) => ({
        ...current,
        [itemId]: normalizeManualSelectionDrafts(
          contextualManualSelections.map<ManualProductSelectionDraft>((selection) =>
            cloneManualSelectionDraft(selection),
          ),
        ),
      }));
      // Il salvataggio dei prodotti manuali è riuscito: lo stato backend non sostituisce il passaggio da Correggi.
      setItemsAwaitingExplicitCorrection((current) => new Set(current).add(itemId));

      enqueueSnackbar("Le selezioni sono state salvate per la futura quotazione.", {
        // La conferma delle selezioni usa lo stesso comportamento dismissibile del resto del flusso.
        ...dismissibleMepaSnackbarOptions("success"),
      });

      closeContextualManualSearch();
    } catch (error) {
      console.error(error);
      enqueueSnackbar("Non riesco a salvare questi dati per la futura quotazione.", {
        variant: "error",
      });
    }
  }, [
    closeContextualManualSearch,
    contextualManualSelections,
    onValidateProductMatch,
    selectedItem,
  ]);

  useEffect(
    () => () => {
      productEvidenceAbortController.current?.abort();
      productDetailsAbortController.current?.abort();
      contextualManualSearchAbortController.current?.abort();
    },
    []
  );
  // Deletion is explicit and guarded because it removes the row from the tender read model.
  const handleDeleteItem = useCallback(
    async (item: ExtractedItemView) => {
      const itemId = String(item?._id ?? "").trim();
      if (!itemId || !onDeleteItem) return;
      const label = String(
        item.normalizedDescription || item.originalDescription || "questa riga"
      ).slice(0, 120);
      const confirmed = window.confirm(
        `Eliminare definitivamente la riga prodotto/servizio?\n\n${label}`
      );
      if (!confirmed) return;
      await onDeleteItem(itemId);
      setDetailPanelOpen(false);
      setEditingItem(null);
    },
    [onDeleteItem]
  );

  return (
    <div className="space-y-5">
      <Panel
        title={boardTitle}
        icon={solutionReview ? <FiLayers className="text-violet-500" /> : <FiCpu className="text-emerald-500" />}
        className="dark:border-white/10 dark:bg-neutral-950/70"
      >
        <div className="flex flex-col gap-6">
          {readOnly ? (
            <div className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/20 dark:text-blue-100">
              La quotazione è già stata creata. Le righe restano consultabili in questa tab, ma prodotti, alternative e validazioni si modificano ora nel modulo Quotazioni.
            </div>
          ) : stats.review > 0 ? (
            <FDBox
              variant="soft"
              radius="xl"
              pad="sm"
              color="warning"
              className="border border-amber-200/70 dark:border-amber-500/20"
            >
              <div className="flex items-start gap-3">
                <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
                <div>
                  <p className="text-xs font-bold text-amber-900 dark:text-amber-100">
                    {stats.review} {stats.review === 1 ? "riga da revisionare" : "righe da revisionare"}
                  </p>
                  <p className="mt-1 text-[11px] leading-5 text-amber-800/90 dark:text-amber-200/80">
                    Apri una riga e scegli esplicitamente <strong>Valida riga</strong> oppure <strong>Correggi riga</strong>. Puoi chiudere il dettaglio in qualsiasi momento e riprendere la revisione in seguito.
                  </p>
                </div>
              </div>
            </FDBox>
          ) : null}
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div className="max-w-4xl">
              <p className="text-sm leading-6 text-slate-600 dark:text-neutral-400">
                {boardDescription}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 xl:justify-end">
              {props.isDev && !readOnly && (
                <FDButton
                  radius="2xl"
                  variant="outline"
                  color="neutral"
                  icon={FiSearch({})}
                  onClick={() => setManualSearchOpen(true)}
                >
                  Ricerca manuale
                </FDButton>
              )}

              {!readOnly ? <FDButton
                radius="2xl"
                variant="solid"
                color="success"
                icon={FiPlus({})}
                onClick={() => setManualCreateOpen(true)}
              >
                {solutionReview ? "Aggiungi voce" : "Aggiungi riga"}
              </FDButton> : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
            <ProductReviewKpi
              label={mainRowsLabel}
              value={String(mainRowsValue)}
              note={
                solutionReview ? "da validare" : lots.length ? `${lots.length} lotti` : undefined
              }
            />
            <ProductReviewKpi
              label={linkedRequirementsLabel}
              value={String(linkedRequirementsValue)}
              note={
                stats.rawTotal !== stats.total ? `${stats.rawTotal} estrazioni totali` : undefined
              }
              tone="violet"
            />
            <ProductReviewKpi
              label={solutionReview ? "Catalogo prodotti" : "Prodotto consigliato trovato"}
              value={String(solutionReview ? stats.catalogProductRows : stats.ready)}
              note={
                solutionReview
                  ? `Componenti bundle: ${bundleComponentRows}`
                  : stats.catalogProductRows
                    ? scorePct(stats.ready / stats.catalogProductRows)
                    : undefined
              }
              tone={solutionReview ? "slate" : "emerald"}
            />
            <ProductReviewKpi
              label={solutionReview ? "Da validare" : "Proposte da confermare"}
              value={String(solutionReview ? stats.review : stats.buyerReview)}
              note={
                solutionReview
                  ? "tecnica/commerciale"
                  : stats.catalogProductRows
                    ? scorePct(stats.buyerReview / stats.catalogProductRows)
                    : undefined
              }
              tone="amber"
            />
            <ProductReviewKpi
              label={noMatchLabel}
              value={String(catalogNotApplicableValue)}
              note={
                solutionReview
                  ? "righe padre/manuali"
                  : stats.catalogProductRows
                    ? scorePct(stats.noMatch / stats.catalogProductRows)
                    : undefined
              }
              tone={solutionReview ? "violet" : "red"}
            />
            <ProductReviewKpi
              label="Revisionate"
              value={String(stats.total - stats.review)}
              note={stats.review ? `${stats.review} da correggere/validare` : "revisione completata"}
              tone="blue"
            />
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="min-w-0 flex-1">
              <FDInput
                value={search}
                onChange={(event: any) => setSearch(event.target.value)}
                placeholder={
                  solutionReview
                    ? "Cerca per descrizione, requisito o servizio..."
                    : "Cerca per descrizione, brand, modello o lotto..."
                }
                size="md"
                radius="2xl"
                variant="outline"
                color="light"
                fullWidth
                leftIcon={<FiSearch className="text-slate-400" />}
              />
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <ProductReviewFiltersMenu
                statusOptions={statusOptions}
                statusFilter={statusFilter}
                onStatusChange={setStatusFilter}
                matchOptions={matchOptions}
                matchFilter={matchFilter}
                onMatchChange={setMatchFilter}
                lotOptions={lotOptions}
                lotFilter={lotFilter}
                onLotChange={setLotFilter}
                showLotFilter={showLotFilter}
                resultCount={filteredItems.length}
                totalCount={stats.total}
              />
              {props.isDev && (
                <FDButton
                  radius="2xl"
                  variant="outline"
                  color="neutral"
                  icon={FiTarget({})}
                  onClick={() => setShowDiagnostics((value) => !value)}
                >
                  Azioni AI
                </FDButton>
              )}
            </div>
          </div>
        </div>
      </Panel>

      {showDiagnostics && props.isDev && (
        <Panel title="Azioni AI e diagnostica" icon={<FiTarget className="text-violet-500" />}>
          <div className="flex flex-wrap gap-2">
            <FDButton
              radius="2xl"
              variant="solid"
              color="primary"
              onClick={props.onRunProductMatchingBatch}
              disabled={readOnly || props.loading === "product-batch" || !stats.total || !props.isDev}
            >
              <span className="font-semibold">Rigenera matching</span>
            </FDButton>

            <FDButton
              radius="2xl"
              variant="solid"
              color="neutral"
              onClick={props.onRunProductAgentsPipeline}
              disabled={readOnly || !canRunProductPipeline}
            >
              <span className="font-semibold">Rilancia pipeline prodotti</span>
            </FDButton>
          </div>
          <ProductDiagnosticsSummary
            productBatchResult={props.productBatchResult}
            productAgentsPipelineResult={props.productAgentsPipelineResult}
          />
        </Panel>
      )}

      <Panel
        title={`${mainPanelLabel} (${reviewEntries.length})`}
        icon={<FiFileText className="text-blue-500" />}
        className="dark:border-white/10 dark:bg-neutral-950/70"
      >
        <div className="space-y-3">
          {visibleEntries.length ? (
            visibleEntries.map((entry) =>
              entry.kind === "bundle" ? (
                <ProductReviewBundleCard
                  key={entry.rowId}
                  group={entry.group}
                  rowId={entry.rowId}
                  selectedItemId={selectedItemId}
                  /* Se almeno una riga del bundle manca nel bridge, lo segnaliamo gia' a livello gruppo. */
                  requiresQuotationLink={entry.group.allItems.some((item) => missingQuotationLinkIds.has(String(item._id ?? extractedItemId(item))))}
                  onSelect={handleSelectProductRow}
                />
              ) : (
                <ProductReviewRow
                  key={entry.rowId}
                  item={entry.item}
                  rowId={entry.rowId}
                  selected={entry.rowId === selectedItemId}
                  /* La riga singola mostra subito se il bridge la considera ancora da completare. */
                  requiresQuotationLink={missingQuotationLinkIds.has(String(entry.item._id ?? extractedItemId(entry.item)))}
                  onSelect={handleSelectProductRow}
                />
              )
            )
          ) : (
            <EmptyState
              text={
                solutionReview
                  ? "Nessun servizio/soluzione trovato con i filtri correnti."
                  : "Nessuna riga fornitura trovata con i filtri correnti."
              }
            />
          )}
          {hasMoreRows ? (
            <div className="flex flex-col items-center justify-between gap-3 rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center sm:flex-row sm:text-left dark:border-neutral-800 dark:bg-neutral-950/70">
              <p className="text-sm text-slate-500 dark:text-neutral-400">
                Mostrate {visibleEntries.length}{" "}
                {solutionReview ? "bundle/righe soluzione" : "righe fornitura"} su{" "}
                {reviewEntries.length}. Il rendering progressivo protegge mobile e notebook
                aziendali da liste molto ampie.
              </p>
              <button
                type="button"
                onClick={() => setVisibleLimit((current) => current + PRODUCT_ROWS_INCREMENT)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 sm:w-auto dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
              >
                Mostra altre{" "}
                {Math.min(PRODUCT_ROWS_INCREMENT, reviewEntries.length - visibleEntries.length)} voci
              </button>
            </div>
          ) : null}
        </div>
      </Panel>

      {stats.linkedTechnicalRequirements > 0 ? (
        <Panel
          title={`${solutionReview ? "Requisiti servizio collegati" : "Specifiche tecniche collegate"} (${stats.linkedTechnicalRequirements})`}
          icon={<FiLayers className="text-blue-500" />}
          className="dark:border-white/10 dark:bg-neutral-950/70"
        >
          <div className="space-y-2">
            {linkedTechnicalRequirementPreviews.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm text-slate-700 dark:border-white/10 dark:bg-neutral-900/60 dark:text-neutral-200"
              >
                <p className="font-semibold text-slate-900 dark:text-neutral-100">{item.title}</p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-neutral-400">
                  {solutionReview
                    ? "Requisito collegato alla soluzione principale · non è una riga prodotto da catalogo."
                    : "Specifica tecnica collegata alla fornitura principale · non è una riga prodotto da quotare."}
                  {item.sourceItemTitle ? ` Riga: ${item.sourceItemTitle}` : ""}
                  {item.documentTitle
                    ? ` · Fonte: ${item.documentTitle}${item.page ? `, pag. ${item.page}` : ""}`
                    : ""}
                </p>
              </div>
            ))}
            {stats.linkedTechnicalRequirements > linkedTechnicalRequirementPreviews.length ? (
              <p className="px-1 text-[12px] text-slate-500 dark:text-neutral-400">
                + {stats.linkedTechnicalRequirements - linkedTechnicalRequirementPreviews.length}{" "}
                requisiti ulteriori disponibili nel dettaglio/diagnostica agentica.
              </p>
            ) : null}
          </div>
        </Panel>
      ) : null}

      <ProductDetailSidePanel
        open={detailPanelOpen}
        item={selectedItem}
        // La guardia viene calcolata sulla riga visualizzata, così ogni riga mantiene il proprio obbligo.
        requiresExplicitCorrection={
          selectedItem
            ? itemsAwaitingExplicitCorrection.has(String(selectedItem._id ?? extractedItemId(selectedItem)))
            : false
        }
        onClose={closeDetailPanel}
        onValidate={readOnly ? undefined : props.onValidate}
        onValidateProductMatch={readOnly ? undefined : props.onValidateProductMatch}
        onEdit={readOnly ? undefined : (item) => setEditingItem(item)}
        onDelete={readOnly ? undefined : handleDeleteItem}
        onOpenProductDetails={openProductDetailsSheet}
        onOpenManualSearch={!readOnly && selectedItem ? () => openContextualManualSearch(selectedItem) : undefined}
        onUseQuotationLink={readOnly ? undefined : handleUseQuotationLink}
        manualSearchOpen={contextualManualSearchOpen}
        onCloseManualSearch={closeContextualManualSearch}
        manualSearchContent={selectedItem ? (
          <ContextualManualSearchPanel
            item={selectedItem}
            query={contextualManualSearchQuery}
            onQueryChange={setContextualManualSearchQuery}
            onSearch={() => {
              void runContextualManualSearch();
            }}
            loading={contextualManualSearchLoading}
            searchMeta={contextualManualSearchMeta}
            results={contextualManualSearchResults}
            manualSelections={contextualManualSelections}
            onToggleCandidate={toggleContextualCandidate}
            onRemoveManualSelection={removeContextualManualSelection}
            onSetPrimary={setContextualManualSelectionPrimary}
            onChangeQuantity={changeContextualManualQuantity}
            onConfirmSelections={() => {
              void confirmContextualManualSelections();
            }}
            onOpenProductDetails={openProductDetailsSheet}
            saving={
              currentLoading === "product-match-validation"
            }
          />
        ) : null}
        onOpenEvidence={props.tenderId ? openProductEvidence : undefined}
        evidence={selectedEvidence}
        evidenceLoading={evidenceLoading}
        evidenceOpen={evidenceOpen}
        onCloseEvidence={closeProductEvidence}
        readOnly={readOnly}
        isDev={props.isDev}
      />

      <AnimatePresence>
        {selectedProductDetailsId ? (
          <div
            className="fixed inset-0 z-[1700] flex justify-end bg-slate-950/30 backdrop-blur-[1px]"
            aria-modal="true"
            role="dialog"
          >
            <div className="h-full w-full max-w-[min(1320px,96vw)]">
              <ProductDetailsReporting
                productId={selectedProductDetailsId}
                onClose={closeProductDetailsSheet}
                abortController={productDetailsAbortController}
              />
            </div>
          </div>
        ) : null}
      </AnimatePresence>

      {!readOnly ? <ManualProductSearchDrawer
        open={manualSearchOpen}
        productQuery={props.productQuery}
        setProductQuery={props.setProductQuery}
        candidates={candidates}
        productSearchMeta={productSearchMeta}
        loading={props.loading}
        onMatchProducts={props.onMatchProducts}
        onClose={() => setManualSearchOpen(false)}
      /> : null}
      {!readOnly && editingItem && (
        <EditExtractedItemDialog
          item={editingItem}
          onClose={() => setEditingItem(null)}
          onSave={async (patch) => {
            // Senza id o callback non possiamo considerare completata la correzione.
            if (!editingItem._id || !props.onUpdateItem) return false;
            if (editingItem._id && props.onUpdateItem) {
              // Una riga inclusa in quotazione ma priva di prodotti selezionati
              // verrà mostrata come richiesta descrittiva nel normale flusso Quotazioni.
              const createsDescriptiveRequest =
                patch.excludeFromQuotation !== true &&
                getItemSelectedProducts(editingItem).length === 0;
              // Il risultato booleano decide se chiudere la modale o permettere un nuovo tentativo.
              const saveResult = await props.onUpdateItem(String(editingItem._id), patch, {
                successMessage: createsDescriptiveRequest
                  ? "Richiesta descrittiva inserita in quotazione"
                  : undefined,
              });
              // Un errore mantiene dati e modale intatti per consentire la correzione o il retry.
              if (saveResult === false) return false;
            }
            // Solo un salvataggio riuscito soddisfa l'obbligo nato dalla conferma manuale.
            const correctedItemId = String(editingItem._id ?? extractedItemId(editingItem));
            // Creiamo un nuovo insieme per notificare a React la rimozione dell'obbligo sulla riga corretta.
            setItemsAwaitingExplicitCorrection((current) => {
              // La copia evita di modificare direttamente lo stato già utilizzato dal rendering corrente.
              const next = new Set(current);
              // La riga appena salvata può ora chiudere normalmente il pannello di dettaglio.
              next.delete(correctedItemId);
              // Il nuovo insieme rappresenta lo stato aggiornato degli obblighi ancora pendenti.
              return next;
            });
            // La modale si chiude appena il backend conferma il salvataggio.
            setEditingItem(null);
            // La correzione completata è l'unico evento che chiude automaticamente anche il side panel bloccato.
            closeDetailPanel();
            return true;
          }}
        />
      )}
      {!readOnly && manualCreateOpen && (
        <CreateExtractedItemDialog
          onClose={() => setManualCreateOpen(false)}
          onCreate={async (payload) => {
            if (props.onCreateManualItem) await props.onCreateManualItem(payload);
            setManualCreateOpen(false);
          }}
        />
      )}
    </div>
  );
});

/** Opens the edit dialog for an existing extracted row. */
function EditExtractedItemDialog({
  item,
  onSave,
  onClose,
}: {
  item: ExtractedItemView;
  onSave: (patch: Record<string, unknown>) => Promise<boolean | void> | boolean | void;
  onClose: () => void;
}) {
  return <ExtractedItemEditor item={item} mode="edit" onSave={onSave} onClose={onClose} />;
}

/** Opens the create dialog for a manual extracted row when AI/parser missed a requirement. */
function CreateExtractedItemDialog({
  onCreate,
  onClose,
}: {
  onCreate: (payload: Record<string, unknown>) => Promise<void> | void;
  onClose: () => void;
}) {
  return <ExtractedItemEditor item={{}} mode="create" onSave={onCreate} onClose={onClose} />;
}

/**
 * Shared editor for create/edit extracted row flows.
 *
 * Each useState mirrors a single form control. Keeping form state local avoids polluting the global
 * MEPA workspace controller with half-edited values and allows the dialog to be discarded safely.
 */
function ExtractedItemEditor({
  item,
  mode = "edit",
  onSave,
  onClose,
}: {
  item: ExtractedItemView;
  mode?: "edit" | "create";
  onSave: (patch: Record<string, unknown>) => Promise<boolean | void> | boolean | void;
  onClose: () => void;
}) {
  const match = item.match;
  const certificationsSource = match?.certifications;
  const certificationsValue = Array.isArray(certificationsSource) ? certificationsSource : [];
  // La modale espone una sola descrizione: è il testo corretto dall'utente e usato dal bridge.
  const [description, setDescription] = useState(
    item.normalizedDescription || item.originalDescription || ""
  );
  // Quantity is kept as string while editing so partial numeric input does not get lost.
  const [quantity, setQuantity] = useState(item.quantity != null ? String(item.quantity) : "");
  // Unit defaults to pieces but remains editable for service/material lines.
  const [unit, setUnit] = useState(item.unit || "pz");
  // Lot/category metadata helps grouping validation without requiring immediate catalog match.
  const [lot, setLot] = useState(String(match?.lot ?? ""));
  // Category hint guides catalog matching when brand/model alone is not enough.
  const [categoryHint, setCategoryHint] = useState(String(match?.categoryHint ?? ""));
  // Certifications are edited as comma-separated text for speed, then normalized on save.
  const [certifications, setCertifications] = useState(certificationsValue.join(", "));
  // Notes capture operator/AI context that does not belong to structured matching attributes.
  const [notes, setNotes] = useState(String(match?.notes ?? ""));
  // Exclusion is explicit governance: the row remains auditable but should not feed quotation.
  const [exclude, setExclude] = useState(Boolean(match?.excludeFromQuotation));
  // Il loading locale previene submit duplicati e governa tutti i comandi di chiusura della modale.
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    // Ignoriamo eventuali click ravvicinati mentre la prima richiesta è ancora in corso.
    if (saving) return;
    // Da questo momento pulsanti e chiusura restano disabilitati fino alla risposta del salvataggio.
    setSaving(true);
    try {
      await onSave({
        // In creazione non esiste ancora una fonte originale: il testo inserito inizializza entrambi i campi.
        // In modifica omettiamo invece `originalDescription`, così il backend conserva il dato estratto per audit.
        ...(mode === "create" ? { originalDescription: description } : {}),
        normalizedDescription: description,
        quantity: quantity.trim() ? Number(quantity) : null,
        unit,
        lot,
        categoryHint,
        certifications: certifications
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean),
        notes,
        excludeFromQuotation: exclude,
      });
    } finally {
      // In caso di errore la modale rimane montata e torna immediatamente utilizzabile per il retry.
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1500] flex items-center justify-center bg-slate-950/30 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-2xl rounded-[28px] bg-white p-5 shadow-2xl dark:bg-neutral-900">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-600">
              Product Requirement
            </p>
            <h3 className="text-lg font-semibold">
              {mode === "create" ? "Aggiungi riga manuale" : "Correggi riga prodotto/servizio"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 dark:border-neutral-800"
          >
            <FiX />
          </button>
        </div>
        <FDBox
          variant="soft"
          radius="xl"
          pad="sm"
          color="warning"
          className="my-3 w-full border border-amber-200/80 bg-amber-50/80 text-amber-950 shadow-sm dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-100"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white dark:bg-amber-400 dark:text-amber-950">
              <FiAlertTriangle className="h-3.5 w-3.5" />
            </span>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.14em] text-amber-800 dark:text-amber-200">
                IMPORTANTE
              </p>
              <p className="mt-1 text-xs font-medium leading-5 text-amber-900 dark:text-amber-100">
                Se la riga viene validata senza un prodotto selezionato, perché riguarda un
                servizio o una soluzione, una necessità non riconducibile al catalogo oppure
                un match catalogo non utilizzabile, l'AI la porterà in Quotazioni come
                richiesta descrittiva. Il buyer dovrà poi essere assegnato direttamente nella
                quotazione.
              </p>
            </div>
          </div>
        </FDBox>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <label className="md:col-span-2 text-xs font-semibold text-slate-500">
            {/* È l'unico testo descrittivo modificabile; la descrizione originale resta nello storico. */}
            Descrizione richiesta
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              className="mt-1 w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none dark:border-neutral-800 dark:bg-neutral-950"
            />
          </label>
          <label className="text-xs font-semibold text-slate-500">
            Quantità
            <input
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              className="mt-1 w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none dark:border-neutral-800 dark:bg-neutral-950"
            />
          </label>
          <label className="text-xs font-semibold text-slate-500">
            Unità
            <input
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
              className="mt-1 w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none dark:border-neutral-800 dark:bg-neutral-950"
            />
          </label>
          <label className="text-xs font-semibold text-slate-500">
            Lotto
            <input
              value={lot}
              onChange={(event) => setLot(event.target.value)}
              className="mt-1 w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none dark:border-neutral-800 dark:bg-neutral-950"
            />
          </label>
          <label className="text-xs font-semibold text-slate-500">
            Categoria suggerita
            <input
              value={categoryHint}
              onChange={(event) => setCategoryHint(event.target.value)}
              className="mt-1 w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none dark:border-neutral-800 dark:bg-neutral-950"
            />
          </label>
          <label className="md:col-span-2 text-xs font-semibold text-slate-500">
            Certificazioni, separate da virgola
            <input
              value={certifications}
              onChange={(event) => setCertifications(event.target.value)}
              className="mt-1 w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none dark:border-neutral-800 dark:bg-neutral-950"
            />
          </label>
          <label className="md:col-span-2 text-xs font-semibold text-slate-500">
            Note operative
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={2}
              className="mt-1 w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none dark:border-neutral-800 dark:bg-neutral-950"
            />
          </label>
          <label className="md:col-span-2 flex cursor-pointer items-start gap-3 rounded-2xl border border-rose-200/80 bg-rose-50/80 p-3.5 text-sm text-rose-950 shadow-sm transition-colors hover:border-rose-300 hover:bg-rose-50 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-100 dark:hover:border-rose-400/40 dark:hover:bg-rose-500/15">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300">
              <FiTrash2 className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">Escludi dalla futura quotazione</span>
              <span className="mt-0.5 block text-xs font-medium leading-5 text-rose-700 dark:text-rose-200/80">
                La riga resterà tracciata nel tab prodotti, ma non verrà trasferita in Quotazioni.
              </span>
            </span>
            <input
              type="checkbox"
              disabled={saving}
              checked={exclude}
              onChange={(event) => setExclude(event.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 accent-rose-600"
            />
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <FDButton radius="xl" variant="outline" color="neutral" size="sm" onClick={onClose} disabled={saving}>
            <span className="font-semibold">Annulla</span>
          </FDButton>

          <FDButton
            radius="xl"
            variant="solid"
            color="success"
            onClick={submit}
            loading={saving}
            disabled={saving || !description.trim()}
          >
            <span className="font-semibold">Salva</span>
          </FDButton>
        </div>
      </div>
    </div>
  );
}

