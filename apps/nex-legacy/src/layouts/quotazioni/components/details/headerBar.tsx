/**
 * Header azioni del dettaglio Quotazione.
 *
 * Include l'export fornitore come azione separata dal normale download/refresh. La visibilità dell'azione segue
 * il ruolo/capability calcolato dal controller, mentre Orders filtra nuovamente le righe esportabili.
 */

import { memo, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
//components UI
import { FDIconButton } from "@nex/fd-ui";
import { ContextMenu } from "@nex/fd-ui";
//icons
import { IoDownloadOutline } from "react-icons/io5";
import { AiOutlineDelete } from "react-icons/ai";
import { RiFileExcel2Line } from "react-icons/ri";
import { QuotazioneDTO } from "layouts/quotazioni/types/quotations";
import NavigationControlsBar from "../NavigationControlsBar";

const IoDownloadOutlineIcon = IoDownloadOutline as React.FC<{ size?: number; className?: string }>;
const AiOutlineDeleteIcon = AiOutlineDelete as React.FC<{ size?: number; className?: string }>;
const RiFileExcel2LineIcon = RiFileExcel2Line as React.FC<{ size?: number; className?: string }>;

// ——————————————————————————————————————————————————————————
// TYPES AND INTERFACES
// ——————————————————————————————————————————————————————————
interface FiltersProps {
  qts: QuotazioneDTO | null;
  loading: boolean;
  canExportSupplierRequest: boolean;
  exportingSupplierRequest: boolean;
  onExportSupplierRequest: () => void;
  onDeleteQuotation: () => void;
  refreshAll: () => void;
}

const HeaderBar: React.FC<FiltersProps> = ({
  qts,
  loading,
  canExportSupplierRequest,
  exportingSupplierRequest,
  onExportSupplierRequest,
  onDeleteQuotation,
  refreshAll,
}) => {
  const navigate = useNavigate();
  const downloadAnchorRef = useRef<HTMLButtonElement>(null);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);

  // torna indietro
  const goBack = () => navigate(`/commerciale/quotazioni`);

  const downloadMenuButtons = useMemo(
    () => [
      {
        title: "Richiesta fornitore · Excel",
        icon: <RiFileExcel2LineIcon size={18} />,
        disabled: exportingSupplierRequest,
        onClick: () => onExportSupplierRequest(),
      },
    ],
    [exportingSupplierRequest, onExportSupplierRequest]
  );

  return (
    <NavigationControlsBar
      loading={loading}
      onBack={goBack}
      onRefresh={refreshAll}
      backTooltip="Torna alla lista delle quotazioni"
      refreshTooltip="Ricarica i dettagli della quotazione"
      rightActions={
        <>
          {canExportSupplierRequest && (
            <>
              <FDIconButton
                ref={downloadAnchorRef}
                variant="text"
                rounded="md"
                loading={exportingSupplierRequest}
                disabled={loading}
                ariaLabel="Apri opzioni download quotazione"
                dataTooltipContent="Download"
                dataTooltipId="general-quotations-tooltip"
                size="small"
                className="border border-neutral-200 dark:border-neutral-800"
                onClick={() => setDownloadMenuOpen((previous) => !previous)}
                icon={<IoDownloadOutlineIcon size={18} />}
              />

              <ContextMenu
                openFor={downloadMenuOpen}
                pos={downloadAnchorRef}
                placement="bottom-end"
                onClose={() => setDownloadMenuOpen(false)}
                menuButtons={downloadMenuButtons}
              />
            </>
          )}
        </>
      }
      afterRefreshActions={
        <>
          {qts?.stato === "BOZZA" && (
            <FDIconButton
              variant="danger"
              rounded="md"
              ariaLabel="Elimina la richiesta di quotazione"
              dataTooltipContent="Elimina la richiesta di quotazione"
              dataTooltipId="general-quotations-tooltip"
              size="small"
              onClick={onDeleteQuotation}
              icon={<AiOutlineDeleteIcon size={18} />}
            />
          )}
        </>
      }
    />
  );
};

export default memo(HeaderBar);
