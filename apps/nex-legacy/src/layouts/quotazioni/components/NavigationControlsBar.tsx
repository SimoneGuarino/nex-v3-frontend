import { memo, ReactNode } from "react";
import { FDBox } from "@nex/fd-ui";
import { FDIconButton } from "@nex/fd-ui";
import { IoReloadOutline, IoReturnUpBackSharp } from "react-icons/io5";

const BackIcon = IoReturnUpBackSharp as React.FC<{
  size?: number;
  className?: string;
}>;

const RefreshIcon = IoReloadOutline as React.FC<{
  size?: number;
  className?: string;
}>;

interface NavigationControlsBarProps {
  leftActions?: ReactNode;
  rightActions?: ReactNode;
  onBack?: () => void;
  onRefresh?: () => void;
  loading?: boolean;
  backTooltip?: string;
  refreshTooltip?: string;
  sticky?: boolean;
  afterRefreshActions?: ReactNode;
}

function NavigationControlsBar({
  leftActions,
  rightActions,
  onBack,
  onRefresh,
  loading = false,
  backTooltip = "Torna indietro",
  refreshTooltip = "Aggiorna i dati",
  sticky = false,
  afterRefreshActions,
}: NavigationControlsBarProps) {
  return (
    <FDBox
      variant="gradient"
      border
      radius="md"
      pad="sm"
      className={`${
        sticky ? "sticky top-0 z-20 shrink-0" : ""
      } mb-2 flex flex-wrap items-center justify-between gap-3 px-6`}
    >
      <div className="flex flex-wrap items-center gap-2">
        {onBack && (
          <FDIconButton
            variant="text"
            rounded="md"
            size="small"
            className="border border-neutral-200 dark:border-neutral-800"
            icon={<BackIcon size={18} />}
            onClick={onBack}
            ariaLabel={backTooltip}
            dataTooltipId="general-quotations-tooltip"
            dataTooltipContent={backTooltip}
          />
        )}

        {leftActions}
      </div>

      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {rightActions}

        {onRefresh && (
          <FDIconButton
            variant="text"
            rounded="md"
            size="small"
            className="border border-neutral-200 dark:border-neutral-800"
            icon={<RefreshIcon size={18} className={loading ? "animate-spin" : ""} />}
            disabled={loading}
            onClick={onRefresh}
            ariaLabel={refreshTooltip}
            dataTooltipId="general-quotations-tooltip"
            dataTooltipContent={refreshTooltip}
          />
        )}
        {afterRefreshActions}
      </div>
    </FDBox>
  );
}

export default memo(NavigationControlsBar);
