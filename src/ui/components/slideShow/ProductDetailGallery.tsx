"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { FaArrowLeft, FaArrowRight, FaExpand, FaTimes } from "react-icons/fa";
import { getCloudinaryImageUrl } from "@/lib/cloudinary/buildCloudinaryDeliveryUrl";
import {
  PLACEHOLDER_PRODUCT_IMAGE,
  isRenderableImageSource,
  resolveSafeImageSource,
} from "@/lib/media/resolveSafeImageSource";
import { logProductImageDiagnostics } from "@/lib/media/productImageDiagnostics";
import styles from "./productDetailGallery.module.css";

type Props = {
  images: string[];
  title: string;
  productSlug?: string;
  productId?: string;
};

function GalleryImage({
  source,
  title,
  expanded = false,
  thumbnail = false,
  priority = false,
  productSlug,
  productId,
}: {
  source: string;
  title: string;
  expanded?: boolean;
  thumbnail?: boolean;
  priority?: boolean;
  productSlug?: string;
  productId?: string;
}) {
  const [failed, setFailed] = useState(false);
  const safe = failed
    ? PLACEHOLDER_PRODUCT_IMAGE
    : resolveSafeImageSource(source, PLACEHOLDER_PRODUCT_IMAGE);
  return (
    <>
      <Image
        src={getCloudinaryImageUrl(safe, expanded ? "modal" : "product-detail")}
        alt={title}
        fill
        sizes={
          thumbnail
            ? "64px"
            : expanded
              ? "(min-width: 1400px) 1200px, 92vw"
              : "(min-width: 1320px) 630px, (min-width: 769px) 50vw, calc(100vw - 32px)"
        }
        priority={priority}
        quality={80}
        draggable={false}
        className={styles.image}
        onError={() => {
          if (!failed) {
            logProductImageDiagnostics({
              area: "product-detail-gallery",
              event: "detail_image_render_failed",
              message: "No se pudo mostrar una imagen de producto.",
              product: { id: productId, slug: productSlug, nombre: title },
              imageUrls: [source],
              selectedImageUrl: source,
              level: "warn",
              dedupeKey: `product-detail-gallery:${productId}:${source}`,
            });
            setFailed(true);
          }
        }}
      />
      {failed && !thumbnail && (
        <span className={styles.failed}>Imagen no disponible</span>
      )}
    </>
  );
}

export function ProductDetailGallery({
  images,
  title,
  productSlug,
  productId,
}: Props) {
  const sources = useMemo(() => {
    const valid = images.filter(isRenderableImageSource);
    return valid.length ? valid : [PLACEHOLDER_PRODUCT_IMAGE];
  }, [images]);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const current = Math.min(index, sources.length - 1);
  const move = (delta: number) =>
    setIndex((value) => (value + delta + sources.length) % sources.length);
  const keyNavigate = (event: React.KeyboardEvent) => {
    if (event.defaultPrevented) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  };
  const imageProps = { title, productSlug, productId };
  return (
    <section
      className={styles.gallery}
      aria-label={`Imágenes de ${title}`}
      onKeyDown={keyNavigate}
    >
      <button
        type="button"
        className={styles.stage}
        aria-label={`Ampliar imagen ${current + 1} de ${sources.length} de ${title}`}
        onClick={() => {
          if (!suppressClick.current) setOpen(true);
          suppressClick.current = false;
        }}
        onTouchStart={(event) => {
          touchX.current = event.changedTouches[0].clientX;
          suppressClick.current = false;
        }}
        onTouchEnd={(event) => {
          if (touchX.current !== null) {
            const delta = touchX.current - event.changedTouches[0].clientX;
            if (Math.abs(delta) > 45 && sources.length > 1) {
              move(delta > 0 ? 1 : -1);
              suppressClick.current = true;
            }
          }
          touchX.current = null;
        }}
      >
        <GalleryImage
          key={sources[current]}
          source={sources[current]}
          {...imageProps}
          priority
        />
        <span className={styles.expand}>
          <FaExpand aria-hidden="true" /> Ampliar
        </span>
      </button>
      <div className={styles.controls}>
        {sources.length > 1 && (
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label="Imagen anterior"
          >
            <FaArrowLeft aria-hidden="true" />
          </button>
        )}
        <span role="status" aria-live="polite">
          {current + 1} / {sources.length}
        </span>
        {sources.length > 1 && (
          <button
            type="button"
            onClick={() => move(1)}
            aria-label="Imagen siguiente"
          >
            <FaArrowRight aria-hidden="true" />
          </button>
        )}
      </div>
      {sources.length > 1 && (
        <div className={styles.thumbnails} aria-label="Elegir imagen">
          {sources.map((source, position) => (
            <button
              type="button"
              key={`${position}:${source}`}
              aria-label={`Ver imagen ${position + 1} de ${title}`}
              aria-pressed={position === current}
              onClick={() => setIndex(position)}
            >
              <GalleryImage
                source={source}
                {...imageProps}
                title=""
                thumbnail
              />
            </button>
          ))}
        </div>
      )}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        initialFocus={closeRef}
        className={styles.dialog}
      >
        <div className={styles.backdrop} aria-hidden="true" />
        <div className={styles.viewerLayout}>
          <DialogPanel className={styles.viewer} onKeyDown={keyNavigate}>
            <div className={styles.viewerHeading}>
              <DialogTitle>{title}</DialogTitle>
              <button
                type="button"
                ref={closeRef}
                onClick={() => setOpen(false)}
                aria-label="Cerrar ampliación"
              >
                <FaTimes aria-hidden="true" />
              </button>
            </div>
            <div className={styles.enlarged}>
              <GalleryImage
                key={sources[current]}
                source={sources[current]}
                {...imageProps}
                expanded
              />
            </div>
            <div className={styles.controls}>
              {sources.length > 1 && (
                <button
                  type="button"
                  onClick={() => move(-1)}
                  aria-label="Imagen anterior ampliada"
                >
                  <FaArrowLeft aria-hidden="true" />
                </button>
              )}
              <span role="status">
                {current + 1} / {sources.length}
              </span>
              {sources.length > 1 && (
                <button
                  type="button"
                  onClick={() => move(1)}
                  aria-label="Imagen siguiente ampliada"
                >
                  <FaArrowRight aria-hidden="true" />
                </button>
              )}
            </div>
          </DialogPanel>
        </div>
      </Dialog>
    </section>
  );
}
