"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FaMapMarkerAlt,
  FaWhatsapp,
  FaCalendarCheck,
  FaRegCommentDots,
  FaChevronDown,
  FaExternalLinkAlt,
  FaPencilAlt,
  FaArrowRight,
} from "react-icons/fa";
import type { InformacionInicialNegocio } from "@/ui/components/perfil-usuario-header/PerfilUsuarioHeader";
import { initialData } from "@/seed/seed";
import { getCloudinaryImageUrl } from "@/lib/cloudinary/buildCloudinaryDeliveryUrl";
import {
  PLACEHOLDER_BUSINESS_IMAGE,
  resolveSafeImageSource,
} from "@/lib/media/resolveSafeImageSource";
import {
  canonicalBusinessProfileUrl,
  profileContactHref,
  profileOfferLabel,
  publicExternalHref,
} from "../helpers/profile-presentation";
import { ShareBusinessProfile } from "./ShareBusinessProfile";
import styles from "./businessProfilePremium.module.css";

interface Props {
  business: InformacionInicialNegocio;
  isOwner: boolean;
  isRestaurant: boolean;
  productCount: number;
  serviceCount: number;
  activeTab: string;
  onSelectTab: (tab: "Productos" | "Negocio") => void;
  followControl: ReactNode;
}

export function BusinessProfileIdentity({
  business,
  isOwner,
  isRestaurant,
  productCount,
  serviceCount,
  activeTab,
  onSelectTab,
  followControl,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const description = business.descripcionNegocio?.trim();
  const location = [business.ciudadNegocio, business.departamentoNegocio]
    .filter(Boolean)
    .join(", ");
  const categories = initialData.categorias
    .filter((category) => business.categoriaIds.includes(category.id))
    .map((category) => category.nombre);
  const contactHref = profileContactHref(
    business.telefonoContacto || business.telefonoNegocio,
  );
  const mapsHref = publicExternalHref(business.urlGoogleMaps);
  const canonicalUrl = canonicalBusinessProfileUrl(business.slugNegocio);
  const website = publicExternalHref(business.sitioWeb);
  const showWebsite = website && new URL(website).href !== canonicalUrl;
  const offer = profileOfferLabel(isRestaurant, productCount, serviceCount);
  const showOffer = offer && activeTab !== offer.tab;
  const socialLinks = [
    { label: "Instagram", value: business.instagram },
    { label: "Facebook", value: business.facebook },
    { label: "TikTok", value: business.tiktok },
    { label: "YouTube", value: business.youtube },
    { label: "X / Twitter", value: business.twitter },
  ].filter((item) => item.value?.trim());
  const hasInfo = Boolean(
    description ||
      location ||
      business.direccionNegocio ||
      business.telefonoContacto ||
      website ||
      socialLinks.length,
  );

  return (
    <section className={styles.identity} aria-label="Presentación del negocio">
      <div className={styles.cover}>
        <Image
          src={
            coverFailed
              ? PLACEHOLDER_BUSINESS_IMAGE
              : getCloudinaryImageUrl(
                  resolveSafeImageSource(
                    business.imagenPortada,
                    PLACEHOLDER_BUSINESS_IMAGE,
                  ),
                  "business-cover",
                )
          }
          alt={`Portada de ${business.nombreNegocio}`}
          fill
          priority
          sizes="(min-width: 1360px) 1320px, 100vw"
          onError={() => setCoverFailed(true)}
        />
        <div className={styles.coverShade} />
      </div>
      <div className={styles.identityContent}>
        <div className={styles.avatarRow}>
          <Image
            className={styles.avatar}
            src={
              avatarFailed
                ? PLACEHOLDER_BUSINESS_IMAGE
                : getCloudinaryImageUrl(
                    resolveSafeImageSource(
                      business.imagenPerfil,
                      PLACEHOLDER_BUSINESS_IMAGE,
                    ),
                    "avatar",
                  )
            }
            alt={`Perfil de ${business.nombreNegocio}`}
            width={96}
            height={96}
            onError={() => setAvatarFailed(true)}
          />
          <ShareBusinessProfile
            url={canonicalUrl}
            title={business.nombreNegocio}
          />
        </div>
        <div className={styles.overview}>
          <div className={styles.intro}>
            {categories.length > 0 && (
              <p className={styles.category}>{categories.join(" · ")}</p>
            )}
            <h1>{business.nombreNegocio}</h1>
            {location && (
              <p className={styles.location}>
                <FaMapMarkerAlt aria-hidden="true" /> {location}
              </p>
            )}
            {description && (
              <div className={styles.description}>
                <p
                  id="business-description"
                  className={expanded ? undefined : styles.descriptionClamped}
                >
                  {description}
                </p>
                {description.length > 110 && (
                  <button
                    type="button"
                    onClick={() => setExpanded((value) => !value)}
                    aria-expanded={expanded}
                    aria-controls="business-description"
                  >
                    {expanded ? "Leer menos" : "Leer más"}
                  </button>
                )}
              </div>
            )}
          </div>
          <div className={styles.conversion}>
            <div className={styles.primaryActions}>
              {showOffer && (
                <button
                  type="button"
                  className={styles.primaryAction}
                  onClick={() => onSelectTab(offer.tab)}
                >
                  {offer.label}
                  <FaArrowRight aria-hidden="true" />
                </button>
              )}
              {contactHref && (
                <a
                  className={
                    showOffer
                      ? styles.contactAction
                      : `${styles.contactAction} ${styles.contactPrimary}`
                  }
                  href={contactHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FaWhatsapp aria-hidden="true" /> WhatsApp
                </a>
              )}
              {!isOwner && business.configReservation && (
                <Link
                  className={styles.reservationAction}
                  href={`/reservas/${business.slugNegocio}`}
                >
                  <FaCalendarCheck aria-hidden="true" /> Reservar
                </Link>
              )}
              {isOwner && (
                <Link
                  className={styles.reservationAction}
                  href="/dashboard/editar-perfil"
                >
                  <FaPencilAlt aria-hidden="true" /> Editar perfil
                </Link>
              )}
            </div>
            <div className={styles.secondaryActions}>
              {!isOwner && followControl}
              {!isOwner && business.configEncuestas && (
                <Link
                  className={styles.quietAction}
                  href={`/encuestas/${business.slugNegocio}`}
                >
                  <FaRegCommentDots aria-hidden="true" /> Evalúanos
                </Link>
              )}
              {mapsHref && (
                <a
                  className={styles.quietAction}
                  href={mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FaMapMarkerAlt aria-hidden="true" /> Cómo llegar
                </a>
              )}
            </div>
          </div>
        </div>
        {hasInfo && (
          <details className={styles.info}>
            <summary>
              Información y contacto <FaChevronDown aria-hidden="true" />
            </summary>
            <div className={styles.infoContent}>
              <div>
                <h2>Visítanos y contáctanos</h2>
                {business.direccionNegocio && (
                  <p>{business.direccionNegocio}</p>
                )}
                {location && <p>{location}</p>}
                {contactHref && (
                  <a href={`tel:+${contactHref.split("/").pop()}`}>
                    {business.telefonoContacto || business.telefonoNegocio}
                  </a>
                )}
                {showWebsite && (
                  <a href={website} target="_blank" rel="noopener noreferrer">
                    Sitio web <FaExternalLinkAlt aria-hidden="true" />
                  </a>
                )}
              </div>
              {socialLinks.length > 0 && (
                <div>
                  <h2>Enlaces del negocio</h2>
                  <ul>
                    {socialLinks.map((item) => {
                      const href = publicExternalHref(item.value);
                      return (
                        <li key={item.label}>
                          {href ? (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {item.label}
                              <FaExternalLinkAlt aria-hidden="true" />
                            </a>
                          ) : (
                            <span>
                              {item.label}: {item.value}{" "}
                              <small>Enlace por confirmar</small>
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
              <p className={styles.profileReference}>
                Perfil: @{business.slugNegocio}
              </p>
            </div>
          </details>
        )}
      </div>
    </section>
  );
}
