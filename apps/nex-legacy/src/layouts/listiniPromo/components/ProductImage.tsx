// src/layouts/listiniPromo/components/ProductImage.tsx
import React, { useMemo, useState } from "react";
import { FDIconButton } from "@nex/fd-ui";
import { FDDialog } from "@nex/fd-ui";
import { FiImage } from "react-icons/fi";
import { IoCloseOutline } from "react-icons/io5";
import type { PromotionProduct } from "../fetchdatas/promos/detailsData";

const ImageIcon = FiImage as React.FC<{ size?: number; className?: string }>;
const CloseIcon = IoCloseOutline as React.FC<{ size?: number; className?: string }>;

// Lo stesso componente serve la card (blocco alto 96px) e la tabella (miniatura 56x56, righe alte 70px).
// La logica è identica: cambiano solo le classi, raccolte in VARIANT_STYLES.
type ProductImageVariant = "card" | "thumb";

type Props = {
  product: PromotionProduct;
  variant?: ProductImageVariant;
};

// Classi applicate a ciascuna variante. Quelle di "card" sono esattamente quelle che prima stavano dentro PromoProductCard.
const VARIANT_STYLES = {
   card: {
    wrapper:
      "h-[90px] w-[90px] flex flex-none justify-center items-center overflow-hidden rounded-md",
    button: "flex h-full w-full items-center justify-center cursor-zoom-in",
    image: "block h-auto w-auto max-h-full max-w-full object-contain",
    placeholder:
      "flex h-full w-full items-center justify-center rounded-md text-neutral-400 dark:text-neutral-500 bg-neutral-50 dark:bg-neutral-800/50",
    placeholderIconSize: 24,
  },
  thumb: {
    wrapper: "flex items-center justify-center",
    button: "flex h-14 w-14 items-center justify-center overflow-hidden rounded-md cursor-zoom-in",
    image: "block max-h-full max-w-full object-contain",
    placeholder:
      "flex h-14 w-14 items-center justify-center rounded-md bg-neutral-50 text-neutral-400 dark:bg-neutral-800/50 dark:text-neutral-500",
    placeholderIconSize: 22,
  },
} as const;

const ProductImage: React.FC<Props> = ({ product, variant = "card" }) => {
  const styles = VARIANT_STYLES[variant]; // Classi della variante visualizzata.

  // Insieme degli URL che il browser non è riuscito a caricare. Serve perché un campo Icecat può contenere un URL valorizzato ma non più accessibile.
  const [failedImageUrls, setFailedImageUrls] = useState<Set<string>>(() => new Set());

  // Controlla l'apertura dell'anteprima ingrandita dell'immagine.
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);

  // Crea la lista delle immagini disponibili in ordine di preferenza.
  // Non tutti i prodotti Icecat hanno HighPic, quindi consideriamo anche le altre dimensioni restituite dal backend.
  const imageCandidates = useMemo(
    () =>
      [
        product.image?.highPic,
        product.image?.pic500x500,
        product.image?.lowPic,
        product.image?.thumbPic,
      ].filter((url): url is string => typeof url === "string" && url.trim().length > 0),
    [
      product.image?.highPic,
      product.image?.pic500x500,
      product.image?.lowPic,
      product.image?.thumbPic,
    ]
  );

  // Se un URL fallisce, passa automaticamente alla variante successiva. Quando finiscono le alternative, verrà mostrato il placeholder.
  const imageUrl = imageCandidates.find((url) => !failedImageUrls.has(url)) ?? null;

  // URL mostrato nell'immagine. In tabella ("thumb") scorre la stessa lista al contrario, cioè parte dalla variante più leggera.
  // L'anteprima ingrandita continua a usare imageUrl, quindi parte sempre dalla più grande.
  const displayUrl = (variant === "thumb" ? [...imageCandidates].reverse() : imageCandidates).find((url) => !failedImageUrls.has(url)) ?? null;

  const handleImageError = (failedUrl: string | null) => {
    if (!failedUrl) return;

    setFailedImageUrls((previousUrls) => {
      const nextUrls = new Set(previousUrls);
      nextUrls.add(failedUrl);
      return nextUrls;
    });
  };

  return (
    <>
      <div className={styles.wrapper}>
        {displayUrl ? (
          <button
            type="button"
            className={styles.button}
            onClick={(e) => {
              e.stopPropagation(); // In tabella evita che il click raggiunga eventuali handler di riga.
              setIsImagePreviewOpen(true);
            }}
            aria-label="Visualizza anteprima immagine prodotto"
          >
            <img
              key={displayUrl}
              className={styles.image}
              src={displayUrl}
              alt={product.descrizioneArticolo || product.denominazioneUscita}
              loading="lazy"
              onError={() => handleImageError(displayUrl)}
            />
          </button>
        ) : (
          <div
            role="img"
            aria-label="Immagine prodotto non disponibile"
            className={styles.placeholder}
          >
            <ImageIcon size={styles.placeholderIconSize} aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Anteprima immagine prodotto. Si apre solo se esiste un'immagine caricabile. */}
      {imageUrl && (
        <FDDialog
          open={isImagePreviewOpen}
          onClose={() => setIsImagePreviewOpen(false)}
          title={
            <div className="w-full flex justify-between items-center gap-2">
              <div className="flex flex-col min-w-0 gap-1">
                <span>
                  {product.productCode} - {product.denominazioneUscita}
                </span>
                {product.descrizioneArticolo && (
                  <span className="text-sm font-normal text-neutral-600 dark:text-neutral-400">
                    {product.descrizioneArticolo}
                  </span>
                )}
              </div>
              <FDIconButton
                icon={<CloseIcon size={17} />}
                variant="danger"
                onClick={() => setIsImagePreviewOpen(false)}
              />
            </div>
          }
          size="2xl"
          hideActions
        >
          <div className="flex items-center justify-center">
            <img
              src={imageUrl}
              alt={product.descrizioneArticolo || product.denominazioneUscita}
              className="max-h-[70vh] w-auto max-w-full object-contain"
              onError={() => handleImageError(imageUrl)}
            />
          </div>
        </FDDialog>
      )}
    </>
  );
};

export default ProductImage;
