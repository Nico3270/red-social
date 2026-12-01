"use client";

import React, { useMemo, useState } from "react";
import type { InformacionInicialNegocio } from "@/ui/components/perfil-usuario-header/PerfilUsuarioHeader";
import type { ProductRedSocial } from "@/interfaces/productRedSocial.interface";
import type { EnhancedPublicacion } from "@/publicaciones/interfaces/enhancedPublicacion.interface";
import type { ServicioData } from "@/servicios/interfaces/servicios.interface";
import type { ResumenPerfil } from "@/perfil/interfaces/resumenPerfil.interface";
import { ProductCard } from "@/ui/components/productos/ProductCard";
import DiscoveryPublicationCard from "@/feed/componentes/DiscoveryPublicationCard";
import ResenaProductoCard from "@/resenas/componentes/ResenaProductoCard";
import { BusinessGuideSection } from "./BusinessGuideSection";
import type { BusinessGuideResolvedPreset } from "@/perfil/guide/business-guide.types";
import type { ProfileCatalogPreloadData } from "@/actions/catalogGroups/preloadProfileCatalog";
import premium from "./businessProfilePremium.module.css";

interface LandingPageProps {
  informacionNegocio: InformacionInicialNegocio;
  productos: ProductRedSocial[];
  publicaciones: EnhancedPublicacion[];
  resenas: EnhancedPublicacion[];
  servicios: ServicioData[];
  resumenPerfil: ResumenPerfil;
  onSelectTab: (
    tab: "Publicaciones" | "Productos" | "Negocio" | "Reseñas",
  ) => void;
  onExploreProducts: (selection: BusinessGuideResolvedPreset) => void;
  onSelectGroupFromNav?: (groupId: string) => void;
  catalogPreloadData?: ProfileCatalogPreloadData;
}

export default function LandingPage({
  informacionNegocio,
  productos = [],
  publicaciones = [],
  resenas = [],
  servicios = [],
  resumenPerfil,
  onSelectTab,
  onExploreProducts,
  catalogPreloadData,
}: LandingPageProps) {
  const [guideOpen, setGuideOpen] = useState(false);
  const [commercialOpen, setCommercialOpen] = useState(false);
  const social = useMemo(
    () =>
      publicaciones.filter(
        (pub) =>
          !(pub.tipo === "TESTIMONIO" && pub.producto) &&
          Boolean(
            pub.titulo?.trim() ||
              pub.descripcion?.trim() ||
              pub.multimedia?.length,
          ),
      ),
    [publicaciones],
  );
  const restaurant = Boolean(catalogPreloadData?.isRestaurantMenuMode);
  const offerLabel = restaurant ? "Del menú" : "Del catálogo";
  const productSelection = productos.slice(0, 2);
  const hasServices = (resumenPerfil.servicios ?? 0) > 0;
  const offerFirst =
    social.length === 0 && (productSelection.length > 0 || hasServices);
  const socialPreview = (
    <section
      className={`${premium.homeSocial} ${offerFirst ? premium.homeSocialCompact : ""}`}
      aria-label="Publicaciones del negocio"
    >
      {!offerFirst && (
        <div className={premium.sectionHeading}>
          <h2>Publicaciones del negocio</h2>
          {social.length > 0 && (
            <button type="button" onClick={() => onSelectTab("Publicaciones")}>
              Ver todas
            </button>
          )}
        </div>
      )}
      {social.length > 0 ? (
        <DiscoveryPublicationCard
          publicacion={social[0]}
          presentation="desktop"
        />
      ) : (
        <div className={offerFirst ? premium.socialNotice : premium.homeEmpty}>
          <p>Este negocio aún no tiene publicaciones para mostrar.</p>
          {!offerFirst && (
            <p>Consulta su información y su oferta disponible.</p>
          )}
        </div>
      )}
      {resenas.length > 0 && (
        <section className={premium.reviewPreview}>
          <div className={premium.sectionHeading}>
            <h2>Opiniones de clientes</h2>
            <button type="button" onClick={() => onSelectTab("Reseñas")}>
              Ver reseñas
            </button>
          </div>
          <ResenaProductoCard publicacion={resenas[0]} />
        </section>
      )}
    </section>
  );
  return (
    <div className={premium.landing} data-profile-home>
      <div
        className={premium.homeSummary}
        data-offer-first={offerFirst || undefined}
      >
        {!offerFirst && socialPreview}
        {(productSelection.length > 0 || hasServices) && (
          <aside className={premium.homeOffer} aria-label="Oferta del negocio">
            {productSelection.length > 0 && (
              <>
                <div className={premium.sectionHeading}>
                  <h2>{offerLabel}</h2>
                  <button
                    type="button"
                    onClick={() => onSelectTab("Productos")}
                  >
                    {restaurant ? "Ver menú" : "Ver catálogo"}
                  </button>
                </div>
                <div className={premium.productSelection}>
                  {productSelection.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      variant="business_profile"
                    />
                  ))}
                </div>
              </>
            )}
            {hasServices && (
              <div className={premium.serviceEntry}>
                <div>
                  <h2>Servicios del negocio</h2>
                  <p>
                    {servicios[0]?.titulo ||
                      "Consulta los servicios disponibles."}
                  </p>
                </div>
                <button type="button" onClick={() => onSelectTab("Negocio")}>
                  Ver servicios
                </button>
              </div>
            )}
          </aside>
        )}
        {offerFirst && socialPreview}
      </div>
      {productos.length > 0 && (
        <details
          className={premium.guideDetails}
          onToggle={(event) => setGuideOpen(event.currentTarget.open)}
        >
          <summary>
            Ayúdame a elegir {restaurant ? "del menú" : "del catálogo"}
          </summary>
          {guideOpen && (
            <BusinessGuideSection
              business={informacionNegocio}
              products={productos}
              onExploreProducts={onExploreProducts}
              onViewCatalog={() => onSelectTab("Productos")}
              onViewBusiness={() => onSelectTab("Negocio")}
              onViewPublications={() => onSelectTab("Publicaciones")}
              serviceCount={resumenPerfil.servicios ?? 0}
              publicationCount={social.length}
              isCommercialGuideOpen={commercialOpen}
              onOpenCommercialGuide={() => setCommercialOpen(true)}
              onCloseCommercialGuide={() => setCommercialOpen(false)}
              catalogPreloadData={catalogPreloadData}
            />
          )}
        </details>
      )}
    </div>
  );
}
