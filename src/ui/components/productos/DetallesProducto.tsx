"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { BsWhatsapp } from "react-icons/bs";
import { InfoEmpresa } from "@/config/config";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { HiOutlineCube } from "react-icons/hi";
import Link from "next/link";
import { toWhatsAppNumber } from "@/lib/contact/phone";
import { ProductRedSocial } from "@/interfaces/productRedSocial.interface";
import { ProductSeller } from "./ProductSeller";
import { ShareProduct } from "./ShareProduct";
import styles from "./productDetail.module.css";
import { useSession } from "next-auth/react";
import { FaComment, FaShoppingCart } from "react-icons/fa";

import { AddFavorites } from "./AddFavorites";
import {
  PLACEHOLDER_PRODUCT_IMAGE,
  isRenderableImageSource,
  resolveSafeImageSource,
} from "@/lib/media/resolveSafeImageSource";
import { reportOperationalWarning } from "@/lib/observability/operationalLogger";
import { useCartCatalogoStore } from "@/store/carro/carro-store";

import { textosFont, titulosPrincipales } from "@/config/fonts";
import FormCrearResenaProducto from "@/resenas/componentes/FormCrearResenaProducto";
import { buildVariantLabel } from "./variantDisplay";
import { ProductQuickAddModal } from "./ProductQuickAddModal";
import { useQuickAddSelection } from "./useQuickAddSelection";
import { trackAnalyticsEvent } from "@/analytics/events";

interface AddToCartProps {
  product: ProductRedSocial;
  telefonoNegocio?: string;
  ubicacionNegocio?: string;
}

type SuccessType = "cart" | "review" | null;

const FALLBACK_IMAGE = PLACEHOLDER_PRODUCT_IMAGE;

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(value);

export const DetallesProducto: React.FC<AddToCartProps> = ({
  product,
  telefonoNegocio,
  ubicacionNegocio,
}) => {
  const { data: session } = useSession();

  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isCartModalOpen, setIsCartModalOpen] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const quickAddCloseReasonRef = useRef<
    "dismissed" | "cancelled" | "completed" | null
  >(null);
  const quickAddWasOpenRef = useRef(false);
  const [successType, setSuccessType] = useState<SuccessType>(null);
  const detailTrackedRef = useRef<string | null>(null);

  const addProductToCart = useCartCatalogoStore(
    (state) => state.addProductToCart,
  );

  const telefonoLimpio = toWhatsAppNumber(
    telefonoNegocio ?? product.telefonoContacto,
    "CO",
  );
  const analyticsNegocioSlug = product.slugNegocio ?? "";
  const {
    activeVariants,
    hasVariants,
    selectedVariant,
    selectedVariantId,
    selectVariant,
    quantity,
    updateQuantity,
    incrementQuantity,
    decrementQuantity,
    resetQuantity,
    resetSelectionState,
    displayPrice: startingPrice,
    modalDisplayPrice,
    showFromPrice,
    currentMaxStock,
    isOutOfStock,
    isActionDisabled,
    requiresVariantSelection,
    effectivePrice,
    effectiveStock,
    effectiveStockIlimitado,
    selectedVariantLabel,
  } = useQuickAddSelection(product);

  const safePrimaryImage = useMemo(
    () => product.imagenes?.find(isRenderableImageSource) ?? FALLBACK_IMAGE,
    [product.imagenes],
  );
  const hasProductSpecs = Boolean(
    product.componentes?.length || product.atributos?.length,
  );

  const displayPrice = selectedVariant ? effectivePrice : startingPrice;
  const description = product.descripcion?.trim() || "";
  const shortDescription = product.descripcionCorta?.trim();
  const needsExpansion = Boolean(
    shortDescription
      ? description && description !== shortDescription
      : description.length > 180,
  );
  const excerpt =
    shortDescription ||
    (needsExpansion
      ? `${description.slice(0, 180).replace(/\s+\S*$/, "")}…`
      : description);

  const whatsappMessage = encodeURIComponent(
    `¡Hola! Estoy interesado en el siguiente producto:\n\n` +
      `*${product.nombre}*\n` +
      `${showFromPrice ? "Precio desde" : "Precio"}: ${formatCurrency(displayPrice)}\n` +
      `${selectedVariantLabel ? `Variante: ${selectedVariantLabel}\n` : ""}\n` +
      `Puedes ver más detalles aquí:\n` +
      `${InfoEmpresa.linkWebProduccion}/producto/${product.slug}`,
  );

  const whatsappUrl = `https://wa.me/${telefonoLimpio}?text=${whatsappMessage}`;

  useEffect(() => {
    if (detailTrackedRef.current === product.id) {
      return;
    }

    detailTrackedRef.current = product.id;

    trackAnalyticsEvent({
      event: "product_detail_viewed",
      timestamp: Date.now(),
      negocioSlug: analyticsNegocioSlug,
      navigationMode: "traditional",
      source: "detalle_producto",
      productId: product.id,
      productSlug: product.slug,
      productName: product.nombre,
      productPrice: displayPrice,
      hasVariants,
    });
  }, [
    analyticsNegocioSlug,
    displayPrice,
    hasVariants,
    product.id,
    product.nombre,
    product.slug,
  ]);

  useEffect(() => {
    if (isCartModalOpen && !quickAddWasOpenRef.current) {
      quickAddWasOpenRef.current = true;
      quickAddCloseReasonRef.current = null;

      trackAnalyticsEvent({
        event: "product_quick_add_opened",
        timestamp: Date.now(),
        negocioSlug: analyticsNegocioSlug,
        navigationMode: "traditional",
        source: "detalle_producto",
        productId: product.id,
        productSlug: product.slug,
        productName: product.nombre,
        productPrice: displayPrice,
        hasVariants,
        availableVariantCount: activeVariants.length,
      });

      return;
    }

    if (!isCartModalOpen && quickAddWasOpenRef.current) {
      quickAddWasOpenRef.current = false;

      trackAnalyticsEvent({
        event: "product_quick_add_closed",
        timestamp: Date.now(),
        negocioSlug: analyticsNegocioSlug,
        navigationMode: "traditional",
        source: "detalle_producto",
        productId: product.id,
        productSlug: product.slug,
        productName: product.nombre,
        productPrice: effectivePrice,
        hadVariantSelected: Boolean(selectedVariant),
        selectedVariantId: selectedVariant?.id,
        quantity,
        closeReason: quickAddCloseReasonRef.current ?? "dismissed",
      });

      quickAddCloseReasonRef.current = null;
    }
  }, [
    activeVariants.length,
    analyticsNegocioSlug,
    displayPrice,
    effectivePrice,
    hasVariants,
    isCartModalOpen,
    product.id,
    product.nombre,
    product.slug,
    quantity,
    selectedVariant,
  ]);

  const openCartModal = () => {
    if (isActionDisabled) {
      return;
    }

    if (!hasVariants) {
      handleAddToCart(1, "direct");
      return;
    }

    resetQuantity();
    setIsCartModalOpen(true);
  };

  const closeCartModal = () => {
    setIsCartModalOpen(false);
    resetSelectionState();
  };

  const handleAddToCart = (
    quantityToAdd = quantity,
    entryPoint: "direct" | "modal" = "modal",
  ) => {
    if (!product.slugNegocio) {
      reportOperationalWarning({
        area: "product-detail",
        event: "product_detail_missing_business_slug",
        message:
          "Se intento agregar al carrito desde detalle sin slug de negocio.",
        context: {
          productId: product.id,
          productSlug: product.slug,
        },
        dedupeKey: `product-detail-missing-business-slug:${product.id}`,
      });

      return;
    }

    if (hasVariants && !selectedVariant) {
      trackAnalyticsEvent({
        event: "product_variant_selection_required",
        timestamp: Date.now(),
        negocioSlug: analyticsNegocioSlug,
        navigationMode: "traditional",
        source: "detalle_producto",
        productId: product.id,
        productSlug: product.slug,
        productName: product.nombre,
        productPrice: displayPrice,
        availableVariantCount: activeVariants.length,
      });

      return;
    }

    if (isOutOfStock) {
      return;
    }

    const effectiveImage = resolveSafeImageSource(
      selectedVariant?.imagenUrl,
      safePrimaryImage,
    );

    if (entryPoint === "modal") {
      trackAnalyticsEvent({
        event: "product_quick_add_confirmed",
        timestamp: Date.now(),
        negocioSlug: analyticsNegocioSlug,
        navigationMode: "traditional",
        source: "detalle_producto",
        productId: product.id,
        productSlug: product.slug,
        productName: product.nombre,
        productPrice: effectivePrice,
        variantId: selectedVariant?.id,
        quantity: quantityToAdd,
      });
    }

    trackAnalyticsEvent({
      event: "product_add_to_cart_clicked",
      timestamp: Date.now(),
      negocioSlug: analyticsNegocioSlug,
      navigationMode: "traditional",
      source: "detalle_producto",
      productId: product.id,
      productSlug: product.slug,
      productName: product.nombre,
      productPrice: effectivePrice,
      variantId: selectedVariant?.id,
      quantity: quantityToAdd,
    });

    const cartProduct = {
      cartItemId: `${product.id}-${selectedVariant?.id ?? "base"}-${Date.now()}`,
      id: product.id,
      slug: product.slug,
      nombre: product.nombre,
      precio: effectivePrice,
      cantidad: quantityToAdd,
      imagen: effectiveImage,
      seccionIds: product.sections,
      descripcionCorta: product.descripcionCorta ?? "",
      negocioFotoPerfil: product.negocioFotoPerfil,
      usaVariantes: hasVariants,
      productVariantId: selectedVariant?.id ?? null,
      variantLabel: selectedVariantLabel,
      stock: effectiveStock,
      stockIlimitado: effectiveStockIlimitado,
    };

    addProductToCart(product.slugNegocio, cartProduct);
    quickAddCloseReasonRef.current =
      entryPoint === "modal" ? "completed" : null;
    closeCartModal();
    setSuccessType("cart");
    setShowSuccess(true);

    window.setTimeout(() => {
      setShowSuccess(false);
      setSuccessType(null);
    }, 2500);
  };

  const handleReviewSuccess = () => {
    setIsReviewModalOpen(false);
    setSuccessType("review");
    setShowSuccess(true);

    window.setTimeout(() => {
      setShowSuccess(false);
      setSuccessType(null);
    }, 2500);
  };

  const whatsappAction = (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="product-detail-whatsapp"
      aria-label={`Consultar por WhatsApp sobre ${product.nombre}`}
      className={styles.whatsapp}
      onClick={() =>
        trackAnalyticsEvent({
          event: "product_whatsapp_clicked",
          timestamp: Date.now(),
          negocioSlug: analyticsNegocioSlug,
          navigationMode: "traditional",
          source: "detalle_producto",
          productId: product.id,
          productSlug: product.slug,
          productName: product.nombre,
          productPrice: displayPrice,
          variantId: selectedVariant?.id,
          quantity,
        })
      }
    >
      <BsWhatsapp aria-hidden="true" />
      <span>WhatsApp</span>
    </a>
  );

  return (
    <div
      className={`${styles.detail} ${textosFont.className}`}
      data-testid="product-detail-view"
    >
      <h1 className={titulosPrincipales.className}>{product.nombre}</h1>
      <ProductSeller product={product} location={ubicacionNegocio} />

      {hasVariants && (
        <p className={styles.options}>
          {selectedVariantLabel ||
            `${activeVariants.length} ${activeVariants.length === 1 ? "opción" : "opciones"}`}
          {isActionDisabled ? (
            <span>Todas las opciones están sin stock.</span>
          ) : (
            !selectedVariant && <span>Elige tus opciones al agregar.</span>
          )}
        </p>
      )}
      <div className={styles.commerce} data-product-commerce>
        <div className={styles.price}>
          <span>{showFromPrice ? "Desde" : "Precio"}</span>
          <strong data-testid="product-detail-price">
            {formatCurrency(displayPrice)}
          </strong>
          <span>
            {isActionDisabled || isOutOfStock
              ? "Sin stock"
              : hasVariants && !selectedVariant
                ? "Según opción"
                : "Disponible"}
          </span>
        </div>
        <div className={styles.commerceActions}>
          {telefonoLimpio && whatsappAction}
          <button
            onClick={openCartModal}
            disabled={isActionDisabled}
            data-testid="product-detail-cart-trigger"
            className={styles.primary}
            aria-label={
              hasVariants
                ? `Elegir opciones de ${product.nombre}`
                : `Agregar ${product.nombre} al carrito`
            }
          >
            <FaShoppingCart aria-hidden="true" />
            <span>
              {isActionDisabled || isOutOfStock
                ? "Sin stock"
                : hasVariants
                  ? "Elegir"
                  : "Agregar"}
            </span>
          </button>
        </div>
      </div>
      <div className={styles.tools}>
        <div className={styles.favorite}>
          <AddFavorites
            id={product.id}
            title={product.nombre}
            price={product.precio}
            slug={product.slug}
            images={[safePrimaryImage]}
            descripcionCorta={product.descripcionCorta ?? ""}
            description={product.descripcion}
            sections={product.sections}
            slugNegocio={product.slugNegocio || ""}
            accessibleLabel={`Guardar ${product.nombre} en favoritos`}
          />
          <span>Favorito</span>
        </div>
        <ShareProduct title={product.nombre} slug={product.slug} />
      </div>

      {excerpt && <p className={styles.description}>{excerpt}</p>}
      {needsExpansion && (
        <details className={styles.disclosure}>
          <summary>Descripción completa</summary>
          <p className={styles.description}>{description}</p>
        </details>
      )}
      {hasProductSpecs && (
        <details className={styles.disclosure}>
          <summary>
            <HiOutlineCube aria-hidden="true" /> Especificaciones
          </summary>
          {Boolean(product.componentes?.length) && (
            <ul className={styles.specs}>
              {product.componentes.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          )}
          {Boolean(product.atributos?.length) && (
            <dl className={styles.attributes}>
              {product.atributos
                ?.slice()
                .sort((a, b) => a.orden - b.orden)
                .map((item) => (
                  <div key={item.id}>
                    <dt>{item.nombre}</dt>
                    <dd>{item.valor}</dd>
                  </div>
                ))}
            </dl>
          )}
        </details>
      )}
      <div className={styles.reviewInvite}>
        {session ? (
          <button onClick={() => setIsReviewModalOpen(true)}>
            <FaComment aria-hidden="true" /> Reseñar este producto
          </button>
        ) : (
          <Link
            href={`/auth/login?callbackUrl=${encodeURIComponent(`/producto/${product.slug}#product-reviews`)}`}
          >
            Inicia sesión para reseñar este producto
          </Link>
        )}
      </div>

      <Dialog
        open={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        className={styles.dialog}
      >
        <div className={styles.backdrop} aria-hidden="true" />
        <div className={styles.dialogLayout}>
          <DialogPanel className={styles.dialogPanel}>
            <div className={styles.dialogHeading}>
              <DialogTitle>Reseñar {product.nombre}</DialogTitle>
              <button
                onClick={() => setIsReviewModalOpen(false)}
                aria-label="Cerrar reseña"
              >
                Cerrar
              </button>
            </div>
            <FormCrearResenaProducto
              productoId={product.id}
              productoNombre={product.nombre}
              productoDescripcion={product.descripcion}
              resenaId={undefined}
              onCancel={() => setIsReviewModalOpen(false)}
              onSuccess={handleReviewSuccess}
            />
          </DialogPanel>
        </div>
      </Dialog>
      <ProductQuickAddModal
        secondaryAction={telefonoLimpio ? whatsappAction : undefined}
        isOpen={isCartModalOpen}
        onClose={(reason) => {
          quickAddCloseReasonRef.current = reason;
          closeCartModal();
        }}
        productName={product.nombre}
        fallbackPrice={product.precio}
        hasVariants={hasVariants}
        activeVariants={activeVariants}
        selectedVariantId={selectedVariantId}
        onSelectVariant={(variantId) => {
          selectVariant(variantId);

          const nextVariant = activeVariants.find(
            (variant) => variant.id === variantId,
          );
          if (!nextVariant) {
            return;
          }

          trackAnalyticsEvent({
            event: "product_variant_selected",
            timestamp: Date.now(),
            negocioSlug: analyticsNegocioSlug,
            navigationMode: "traditional",
            source: "detalle_producto",
            productId: product.id,
            productSlug: product.slug,
            productName: product.nombre,
            productPrice: nextVariant.precio ?? product.precio,
            variantId: nextVariant.id,
            variantLabel: buildVariantLabel(nextVariant),
            availableVariantCount: activeVariants.length,
          });
        }}
        selectedVariantLabel={selectedVariantLabel}
        modalDisplayPrice={modalDisplayPrice}
        shouldShowFromPrice={showFromPrice}
        currentMaxStock={currentMaxStock}
        quantity={quantity}
        onQuantityChange={updateQuantity}
        onDecreaseQuantity={decrementQuantity}
        onIncreaseQuantity={incrementQuantity}
        requiresVariantSelection={requiresVariantSelection}
        isOutOfStock={isOutOfStock}
        isActionDisabled={isActionDisabled}
        onConfirm={() => handleAddToCart(quantity, "modal")}
      />

      <div
        role="status"
        className={styles.success}
        data-visible={showSuccess || undefined}
      >
        {showSuccess
          ? successType === "review"
            ? "¡Reseña enviada exitosamente!"
            : "¡Producto agregado al carrito!"
          : ""}
      </div>
    </div>
  );
};
