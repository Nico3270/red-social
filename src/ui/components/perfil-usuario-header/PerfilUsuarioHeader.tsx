"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useActiveHorizontalItem } from "@/hooks/useActiveHorizontalItem";
import {
  FaRegNewspaper,
  FaStore,
  FaBriefcase,
  FaHome,
  FaStar,
} from "react-icons/fa";
import clsx from "clsx";
import { BusinessProfileIdentity } from "@/perfil/componentes/BusinessProfileIdentity";
import premium from "@/perfil/componentes/businessProfilePremium.module.css";
import type { ProductRedSocial } from "@/interfaces/productRedSocial.interface";
import { EstadoNegocio } from "@prisma/client";
import { ProductGridWithSectionFilter } from "../sectonFilterBar/SectionFilterBar";
import Image from "next/image";
import FeedPublicaciones from "@/publicaciones/componentes/FeedPublicaciones";
import ServicioViewer from "@/servicios/componentes/ServicioViewer";
import ResenaProductoCard from "@/resenas/componentes/ResenaProductoCard";
import type { ServicioData } from "@/servicios/interfaces/servicios.interface";
import { useSession } from "next-auth/react";
import { FollowButton } from "@/feed/componentes/FollowButton";
import type { EnhancedPublicacion } from "@/publicaciones/interfaces/enhancedPublicacion.interface";
import type { ResumenPerfil } from "@/perfil/interfaces/resumenPerfil.interface";
import LandingPage from "@/perfil/componentes/ PerfilLanding";
import type {
  BusinessGuideResolvedPreset,
  ProductGuideExploreContext,
} from "@/perfil/guide/business-guide.types";
import CatalogGroupsPublicView from "@/ui/components/dashboard/catalogGroups/CatalogGroupsPublicView";
import RestaurantCatalogView from "@/ui/components/dashboard/catalogGroups/RestaurantCatalogView";
import type { CatalogGroupTreeNode } from "@/actions/catalogGroups/getCatalogGroupsTree";
import type { ProfileCatalogPreloadData } from "@/actions/catalogGroups/preloadProfileCatalog";
import {
  buildProfileUrl,
  findGroupInTree,
  getFirstValidGroup,
  isValidGroup,
  resolveGroupSlugToIdInTree,
  urlParamToTab,
} from "@/perfil/helpers/catalog-group-url";
import {
  resolveSectionSlugToId,
  resolveSectionIdToSlug,
} from "@/perfil/helpers/catalog-section-url";
import { trackAnalyticsEvent } from "@/analytics/events";
import {
  reportOperationalError,
  reportOperationalWarning,
} from "@/lib/observability/operationalLogger";

interface TabErrorBoundaryState {
  hasError: boolean;
}

class TabErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  TabErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): TabErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    reportOperationalError({
      area: "public-profile",
      event: "profile_tab_render_failed",
      message: "Una pestaña del perfil público falló durante el renderizado.",
      error,
      context: {
        componentStack: errorInfo.componentStack,
      },
      dedupeKey: `profile-tab-render-failed:${error.message}`,
    });
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export interface InformacionInicialNegocio {
  nombreNegocio: string;
  slugNegocio: string;
  negocioId: string;
  descripcionNegocio: string;
  telefonoNegocio: string;
  ciudadNegocio: string;
  departamentoNegocio: string;
  direccionNegocio?: string;
  telefonoContacto?: string;
  imagenPerfil?: string;
  imagenPortada?: string;
  sitioWeb?: string;
  urlGoogleMaps?: string;
  facebook?: string;
  instagram?: string;
  twitter?: string;
  tiktok?: string;
  youtube?: string;
  latitudNegocio: number;
  longitudNegocio: number;
  categoriaIds: string[];
  seccionesIds: string[];
  estadoNegocio: EstadoNegocio;
  configReservation: boolean;
  configEncuestas: boolean;
}

interface Props {
  activeTabComponent:
    | "Inicio"
    | "Publicaciones"
    | "Productos"
    | "Negocio"
    | "Reseñas";
  productos?: ProductRedSocial[];
  publicaciones?: EnhancedPublicacion[];
  informacionNegocio?: InformacionInicialNegocio;
  seccionesProductos?: { id: string; nombre: string; slug: string };
  resumenPerfil?: ResumenPerfil;
  resenas?: EnhancedPublicacion[];
  servicios?: ServicioData[];
  catalogPreloadData?: ProfileCatalogPreloadData;
  initialTab?: string;
  initialGroupSlug?: string;
  initialSectionSlug?: string;
}

type ProfileTab =
  | "Inicio"
  | "Publicaciones"
  | "Productos"
  | "Negocio"
  | "Reseñas";

export default function PerfilUsuarioHeader({
  productos = [],
  publicaciones = [],
  activeTabComponent,
  informacionNegocio,
  resumenPerfil,
  catalogPreloadData,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // History can update the URL before cached server props are replaced.
  const tabFromUrl = searchParams.get("tab") ?? undefined;
  const groupSlugFromUrl = searchParams.get("group") ?? undefined;
  const sectionSlugFromUrl = searchParams.get("section");
  const navigationMode = catalogPreloadData?.navigationMode || "traditional";
  const analyticsNavigationMode =
    navigationMode === "catalogGroups" ? "catalog_groups" : "traditional";
  const catalogGroupsTree = useMemo(
    () =>
      (catalogPreloadData?.catalogGroupsTree ?? []) as CatalogGroupTreeNode[],
    [catalogPreloadData?.catalogGroupsTree],
  );
  const shouldDefaultToProducts = useMemo(() => {
    if (tabFromUrl) {
      return false;
    }

    const productCount = resumenPerfil?.productos ?? productos.length ?? 0;
    const publicationCount = resumenPerfil?.publicaciones ?? 0;
    const serviceCount = resumenPerfil?.servicios ?? 0;
    const reviewCount = resumenPerfil?.reseñas ?? 0;
    const maxNonProductCount = Math.max(
      publicationCount,
      serviceCount,
      reviewCount,
    );
    const hasCatalogGroups = Boolean(
      catalogPreloadData?.hasCatalogGroups &&
        (catalogPreloadData?.catalogGroupsTree?.length ?? 0) > 0,
    );
    const hasRestaurantMenu = Boolean(catalogPreloadData?.isRestaurantMenuMode);
    const hasStrongTraditionalCatalog =
      productCount >= 12 && productCount >= Math.max(1, maxNonProductCount) * 2;

    return hasRestaurantMenu || hasCatalogGroups || hasStrongTraditionalCatalog;
  }, [
    catalogPreloadData?.catalogGroupsTree,
    catalogPreloadData?.hasCatalogGroups,
    catalogPreloadData?.isRestaurantMenuMode,
    tabFromUrl,
    productos.length,
    resumenPerfil?.productos,
    resumenPerfil?.publicaciones,
    resumenPerfil?.reseñas,
    resumenPerfil?.servicios,
  ]);
  const requestedTab = useMemo(
    () =>
      ((tabFromUrl
        ? urlParamToTab(tabFromUrl)
        : shouldDefaultToProducts
          ? "Productos"
          : activeTabComponent) as ProfileTab) || "Inicio",
    [activeTabComponent, tabFromUrl, shouldDefaultToProducts],
  );
  const requestedGroupIdFromUrl = useMemo(
    () => resolveGroupSlugToIdInTree(groupSlugFromUrl, catalogGroupsTree),
    [catalogGroupsTree, groupSlugFromUrl],
  );
  const resolvedGroupId = useMemo(() => {
    if (groupSlugFromUrl) {
      if (
        requestedGroupIdFromUrl &&
        isValidGroup(requestedGroupIdFromUrl, catalogGroupsTree)
      ) {
        return requestedGroupIdFromUrl;
      }

      if (
        catalogPreloadData?.initialGroupId &&
        isValidGroup(catalogPreloadData.initialGroupId, catalogGroupsTree)
      ) {
        return catalogPreloadData.initialGroupId;
      }

      if (navigationMode === "catalogGroups" && catalogGroupsTree.length > 0) {
        return getFirstValidGroup(catalogGroupsTree);
      }
    }

    return null;
  }, [
    catalogGroupsTree,
    catalogPreloadData?.initialGroupId,
    groupSlugFromUrl,
    navigationMode,
    requestedGroupIdFromUrl,
  ]);
  const resolvedGroupNode = useMemo(
    () =>
      resolvedGroupId
        ? findGroupInTree(resolvedGroupId, catalogGroupsTree)
        : null,
    [catalogGroupsTree, resolvedGroupId],
  );
  const initialSectionId = useMemo(
    () => resolveSectionSlugToId(sectionSlugFromUrl),
    [sectionSlugFromUrl],
  );

  const [retainedSectionId, setRetainedSectionId] = useState<string | null>(
    initialSectionId,
  );
  const [activeTab, setActiveTab] = useState<ProfileTab>(requestedTab);
  const [servicios, setServicios] = useState<ServicioData[]>([]);
  const [loadingServicios, setLoadingServicios] = useState(false);
  const [serviciosError, setServiciosError] = useState(false);
  const [serviciosRetry, setServiciosRetry] = useState(0);
  const [productGuideContext, setProductGuideContext] =
    useState<ProductGuideExploreContext | null>(null);
  const [selectedGroupIdFromNav, setSelectedGroupIdFromNav] = useState<
    string | null
  >(resolvedGroupId);
  const previousTabRef = useRef<string>(
    requestedTab === "Productos" ? "direct" : requestedTab,
  );
  const invalidGroupTrackedRef = useRef(false);
  const deepLinkTrackedRef = useRef<string | null>(null);

  const { data: session } = useSession();
  const isNegocio =
    session?.user.negocioSlug === informacionNegocio?.slugNegocio;

  const resenas = useMemo(
    () =>
      publicaciones.filter((pub) => pub.tipo === "TESTIMONIO" && pub.producto),
    [publicaciones],
  );

  const selectedGroupNodeFromNav = useMemo(
    () =>
      selectedGroupIdFromNav
        ? findGroupInTree(selectedGroupIdFromNav, catalogGroupsTree)
        : null,
    [catalogGroupsTree, selectedGroupIdFromNav],
  );
  const currentProfileUrl = useMemo(() => {
    if (!informacionNegocio?.slugNegocio) {
      return pathname || "";
    }

    return buildProfileUrl(
      informacionNegocio.slugNegocio,
      searchParams.get("tab") ?? undefined,
      searchParams.get("group") ?? undefined,
      searchParams.get("section") ?? undefined,
    );
  }, [informacionNegocio?.slugNegocio, pathname, searchParams]);
  const pendingProfileUrlRef = useRef(currentProfileUrl);

  useEffect(() => {
    pendingProfileUrlRef.current = currentProfileUrl;
  }, [currentProfileUrl]);

  const navigateToProfileUrl = useCallback(
    (nextUrl: string, mode: "push" | "replace" = "replace") => {
      if (!nextUrl || pendingProfileUrlRef.current === nextUrl) {
        return;
      }

      pendingProfileUrlRef.current = nextUrl;

      if (mode === "replace") {
        router.replace(nextUrl, { scroll: false });
        return;
      }

      router.push(nextUrl, { scroll: false });
    },
    [router],
  );

  useEffect(() => {
    setActiveTab(requestedTab);
  }, [requestedTab]);

  useEffect(() => {
    setSelectedGroupIdFromNav((currentGroupId) => {
      if (
        requestedTab !== "Productos" &&
        !groupSlugFromUrl &&
        currentGroupId &&
        findGroupInTree(currentGroupId, catalogGroupsTree)
      )
        return currentGroupId;
      return resolvedGroupId;
    });
  }, [catalogGroupsTree, groupSlugFromUrl, requestedTab, resolvedGroupId]);

  useEffect(() => {
    if (requestedTab === "Productos") setRetainedSectionId(initialSectionId);
  }, [requestedTab, initialSectionId]);

  // Both controls operate on inventory already present in the client. Native
  // history is integrated with Next 15 useSearchParams and avoids an unnecessary
  // server render racing with the next tab click. Deep links still work on load.
  const replaceSelectionUrl = useCallback((nextUrl: string) => {
    pendingProfileUrlRef.current = nextUrl;
    window.history.replaceState(null, "", nextUrl);
  }, []);

  const handleCatalogSectionChange = useCallback(
    (sectionId: string | null) => {
      setRetainedSectionId(sectionId);
      if (!informacionNegocio?.slugNegocio) return;
      replaceSelectionUrl(
        buildProfileUrl(
          informacionNegocio.slugNegocio,
          "productos",
          selectedGroupNodeFromNav?.slug,
          resolveSectionIdToSlug(sectionId) ?? undefined,
        ),
      );
    },
    [
      informacionNegocio?.slugNegocio,
      replaceSelectionUrl,
      selectedGroupNodeFromNav?.slug,
    ],
  );

  const handleCatalogGroupChange = useCallback(
    (newGroupId: string | null) => {
      // A mount/report of the current group is not a navigation intent.
      if (selectedGroupIdFromNav === newGroupId) return;
      setSelectedGroupIdFromNav(newGroupId);
      setRetainedSectionId(null);
      if (
        activeTab !== "Productos" ||
        navigationMode !== "catalogGroups" ||
        !informacionNegocio?.slugNegocio
      )
        return;
      const nextGroupSlug = newGroupId
        ? findGroupInTree(newGroupId, catalogGroupsTree)?.slug
        : undefined;
      if (newGroupId && !nextGroupSlug) return;
      replaceSelectionUrl(
        buildProfileUrl(
          informacionNegocio.slugNegocio,
          "productos",
          nextGroupSlug,
        ),
      );
    },
    [
      activeTab,
      catalogGroupsTree,
      informacionNegocio?.slugNegocio,
      navigationMode,
      replaceSelectionUrl,
      selectedGroupIdFromNav,
    ],
  );

  const handleExploreGuideProducts = useCallback(
    (selection: BusinessGuideResolvedPreset) => {
      setActiveTab("Productos");

      if (!informacionNegocio?.slugNegocio) {
        return;
      }

      const shouldOpenFullCatalog = selection.preset.id === "universal:catalog";

      if (shouldOpenFullCatalog) {
        setProductGuideContext(null);
        setSelectedGroupIdFromNav(null);
        navigateToProfileUrl(
          buildProfileUrl(informacionNegocio.slugNegocio, "productos"),
          "push",
        );
        return;
      }

      setProductGuideContext(selection.exploreContext);

      if (selection.exploreContext.groupId) {
        setSelectedGroupIdFromNav(selection.exploreContext.groupId);
      } else if (navigationMode === "catalogGroups") {
        setSelectedGroupIdFromNav(null);
      }

      const targetGroupSlug =
        selection.exploreContext.groupSlug ||
        (selection.exploreContext.groupId
          ? findGroupInTree(selection.exploreContext.groupId, catalogGroupsTree)
              ?.slug
          : undefined);

      navigateToProfileUrl(
        buildProfileUrl(
          informacionNegocio.slugNegocio,
          "productos",
          targetGroupSlug,
        ),
        "push",
      );
    },
    [
      catalogGroupsTree,
      informacionNegocio?.slugNegocio,
      navigateToProfileUrl,
      navigationMode,
    ],
  );

  const handleChangeTab = useCallback(
    (tab: ProfileTab) => {
      if (tab === activeTab) {
        return;
      }

      setActiveTab(tab);

      if (informacionNegocio?.slugNegocio) {
        const groupSlug =
          tab === "Productos" && navigationMode === "catalogGroups"
            ? selectedGroupNodeFromNav?.slug
            : undefined;

        const nextUrl = buildProfileUrl(
          informacionNegocio.slugNegocio,
          tab,
          groupSlug,
          tab === "Productos"
            ? (resolveSectionIdToSlug(retainedSectionId) ?? undefined)
            : undefined,
        );
        // A bare URL defaults to the menu; preserve an explicit Inicio intent.
        navigateToProfileUrl(
          tab === "Inicio" ? `${nextUrl}?tab=inicio` : nextUrl,
          "push",
        );
        trackAnalyticsEvent({
          event: "catalog_group_tab_selected",
          timestamp: Date.now(),
          negocioSlug: informacionNegocio.slugNegocio,
          navigationMode: analyticsNavigationMode,
          source: "url",
          tab,
          previousTab: activeTab,
          groupSlug,
        });
      }
    },
    [
      activeTab,
      analyticsNavigationMode,
      informacionNegocio?.slugNegocio,
      navigateToProfileUrl,
      navigationMode,
      selectedGroupNodeFromNav?.slug,
      retainedSectionId,
    ],
  );

  useEffect(() => {
    if (
      navigationMode === "catalogGroups" &&
      groupSlugFromUrl &&
      !requestedGroupIdFromUrl &&
      resolvedGroupNode &&
      informacionNegocio?.slugNegocio &&
      !invalidGroupTrackedRef.current
    ) {
      invalidGroupTrackedRef.current = true;

      trackAnalyticsEvent({
        event: "catalog_group_invalid_url_fallback",
        timestamp: Date.now(),
        negocioSlug: informacionNegocio.slugNegocio,
        navigationMode: analyticsNavigationMode,
        source: "url",
        requestedGroupSlug: groupSlugFromUrl,
        fallbackGroupId: resolvedGroupNode.id,
        fallbackGroupSlug: resolvedGroupNode.slug,
        fallbackGroupName: resolvedGroupNode.nombre ?? "",
      });

      reportOperationalWarning({
        area: "public-profile",
        event: "catalog_group_invalid_url_fallback",
        message:
          "Se detectó un deep link inválido y se aplicó fallback a un grupo válido.",
        context: {
          negocioSlug: informacionNegocio.slugNegocio,
          requestedGroupSlug: groupSlugFromUrl,
          fallbackGroupId: resolvedGroupNode.id,
          fallbackGroupSlug: resolvedGroupNode.slug,
        },
        dedupeKey: `invalid-group-fallback:${informacionNegocio.slugNegocio}:${groupSlugFromUrl}`,
      });

      if (requestedTab === "Productos") {
        navigateToProfileUrl(
          buildProfileUrl(
            informacionNegocio.slugNegocio,
            "productos",
            resolvedGroupNode.slug,
          ),
          "replace",
        );
      }
    }
  }, [
    analyticsNavigationMode,
    informacionNegocio?.slugNegocio,
    groupSlugFromUrl,
    navigationMode,
    navigateToProfileUrl,
    requestedGroupIdFromUrl,
    requestedTab,
    resolvedGroupNode,
  ]);

  useEffect(() => {
    if (
      activeTab !== "Productos" ||
      !informacionNegocio?.slugNegocio ||
      !resolvedGroupNode ||
      !groupSlugFromUrl
    ) {
      return;
    }

    const deepLinkKey = `${resolvedGroupNode.id}:${groupSlugFromUrl}`;
    if (deepLinkTrackedRef.current === deepLinkKey) {
      return;
    }

    deepLinkTrackedRef.current = deepLinkKey;
    trackAnalyticsEvent({
      event: "group_deep_link_opened",
      timestamp: Date.now(),
      negocioSlug: informacionNegocio.slugNegocio,
      navigationMode: analyticsNavigationMode,
      source: "url",
      groupId: resolvedGroupNode.id,
      groupSlug: resolvedGroupNode.slug,
      groupName: resolvedGroupNode.nombre ?? "",
      urlParams: {
        tab: tabFromUrl ?? "",
        group: groupSlugFromUrl,
      },
    });
  }, [
    activeTab,
    analyticsNavigationMode,
    informacionNegocio?.slugNegocio,
    groupSlugFromUrl,
    tabFromUrl,
    resolvedGroupNode,
  ]);

  useEffect(() => {
    if (activeTab !== "Productos" || !informacionNegocio?.slugNegocio) {
      previousTabRef.current = activeTab;
      return;
    }

    trackAnalyticsEvent({
      event: "products_tab_opened",
      timestamp: Date.now(),
      negocioSlug: informacionNegocio.slugNegocio,
      navigationMode: analyticsNavigationMode,
      source: "url",
      fromTab: previousTabRef.current,
      groupId: selectedGroupNodeFromNav?.id,
      groupSlug: selectedGroupNodeFromNav?.slug,
      isDeepLink: Boolean(groupSlugFromUrl),
    });

    previousTabRef.current = activeTab;
  }, [
    activeTab,
    analyticsNavigationMode,
    informacionNegocio?.slugNegocio,
    groupSlugFromUrl,
    selectedGroupNodeFromNav?.id,
    selectedGroupNodeFromNav?.slug,
  ]);

  useEffect(() => {
    const fetchServicios = async () => {
      if (
        activeTab !== "Negocio" ||
        !informacionNegocio?.slugNegocio ||
        servicios.length > 0
      ) {
        return;
      }

      try {
        setLoadingServicios(true);
        setServiciosError(false);
        const res = await fetch(
          `/api/getServiciosBySlug?slug=${informacionNegocio.slugNegocio}`,
        );
        if (!res.ok) throw new Error("Error al obtener servicios");
        const data = await res.json();
        setServicios(data.servicios || []);
      } catch (err) {
        reportOperationalError({
          area: "public-profile",
          event: "profile_services_fetch_failed",
          message:
            "No fue posible cargar los servicios del negocio en el perfil público.",
          error: err,
          context: {
            negocioSlug: informacionNegocio.slugNegocio,
            activeTab,
          },
          dedupeKey: `profile-services-fetch:${informacionNegocio.slugNegocio}`,
        });
        setServiciosError(true);
        setServicios([]);
      } finally {
        setLoadingServicios(false);
      }
    };

    void fetchServicios();
  }, [
    activeTab,
    informacionNegocio?.slugNegocio,
    servicios.length,
    serviciosRetry,
  ]);

  const tabAccentStyles: Record<ProfileTab, string> = {
    Inicio: "text-slate-600",
    Publicaciones: "text-sky-600",
    Productos: "text-rose-700",
    Negocio: "text-emerald-600",
    Reseñas: "text-violet-600",
  };
  const tabs = [
    { name: "Inicio", isActive: true },
    {
      name: "Productos",
      isActive:
        (resumenPerfil?.productos ?? 0) > 0 || catalogGroupsTree.length > 0,
    },
    { name: "Negocio", isActive: (resumenPerfil?.servicios ?? 0) > 0 },
    {
      name: "Publicaciones",
      isActive: (resumenPerfil?.publicaciones ?? 0) > 0,
    },
    { name: "Reseñas", isActive: (resumenPerfil?.reseñas ?? 0) > 0 },
  ].filter((tab) => tab.isActive) as Array<{
    name: ProfileTab;
    isActive: boolean;
  }>;

  useEffect(() => {
    if (!tabs.some((tab) => tab.name === activeTab)) {
      setActiveTab(tabs[0]?.name ?? "Inicio");
    }
  }, [activeTab, tabs]);
  const profileRef = useRef<HTMLDivElement>(null);
  const tabsRailRef = useActiveHorizontalItem(activeTab);
  // Observe the existing global header, including its desktop categories. Do not
  // alter shared navigation; the menu rail belongs below its actual fixed edge.
  useEffect(() => {
    const host =
      document.querySelector("[data-mobile-profile]") ||
      document.querySelector("header")?.parentElement;
    if (!host) return;
    let observedHeader: Element | null = null;
    const alignMenu = () => {
      const header = host.querySelector("header");
      if (header !== observedHeader) {
        observer.disconnect();
        observedHeader = header;
        if (header) observer.observe(header);
      }
      if (header)
        profileRef.current?.style.setProperty(
          "--business-profile-sticky-offset",
          `${Math.ceil(header.getBoundingClientRect().height)}px`,
        );
    };
    const observer = new ResizeObserver(alignMenu);
    const mutations = new MutationObserver(alignMenu);
    mutations.observe(host, { childList: true });
    alignMenu();
    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, []);

  return (
    <div ref={profileRef} className={premium.profile} data-business-profile>
      {informacionNegocio && (
        <BusinessProfileIdentity
          key={informacionNegocio.slugNegocio}
          business={informacionNegocio}
          isOwner={Boolean(isNegocio)}
          isRestaurant={Boolean(catalogPreloadData?.isRestaurantMenuMode)}
          productCount={resumenPerfil?.productos ?? productos.length}
          serviceCount={resumenPerfil?.servicios ?? 0}
          activeTab={activeTab}
          onSelectTab={handleChangeTab}
          followControl={
            <FollowButton
              followedId={informacionNegocio.negocioId}
              type="USER_TO_BUSINESS"
              className={premium.follow}
            />
          }
        />
      )}
      <div className={premium.body}>
        <nav ref={tabsRailRef} className={premium.tabs} aria-label="Contenido del negocio">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.name;
            const label =
              tab.name === "Productos" &&
              catalogPreloadData?.isRestaurantMenuMode
                ? "Menú"
                : tab.name === "Negocio"
                  ? "Servicios"
                  : tab.name;
            const icon =
              tab.name === "Inicio" ? (
                <FaHome
                  className={clsx(
                    "text-base lg:text-lg",
                    isActive ? tabAccentStyles[tab.name] : "text-slate-400",
                  )}
                />
              ) : tab.name === "Publicaciones" ? (
                <FaRegNewspaper
                  className={clsx(
                    "text-base lg:text-lg",
                    isActive ? tabAccentStyles[tab.name] : "text-slate-400",
                  )}
                />
              ) : tab.name === "Productos" ? (
                <FaStore
                  className={clsx(
                    "text-base lg:text-lg",
                    isActive ? tabAccentStyles[tab.name] : "text-slate-400",
                  )}
                />
              ) : tab.name === "Negocio" ? (
                <FaBriefcase
                  className={clsx(
                    "text-base lg:text-lg",
                    isActive ? tabAccentStyles[tab.name] : "text-slate-400",
                  )}
                />
              ) : (
                <FaStar
                  className={clsx(
                    "text-base lg:text-lg",
                    isActive ? tabAccentStyles[tab.name] : "text-slate-400",
                  )}
                />
              );

            return (
              <button
                key={tab.name}
                onClick={() => handleChangeTab(tab.name)}
                className={premium.tab}
                data-active={isActive}
                aria-current={isActive ? "page" : undefined}
                aria-pressed={isActive}
              >
                {icon}
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className={premium.content} id="business-profile-content">
          {activeTab === "Inicio" &&
            (informacionNegocio &&
            resumenPerfil &&
            Object.values(resumenPerfil).some((count) => count > 0) ? (
              <LandingPage
                informacionNegocio={informacionNegocio!}
                productos={productos}
                publicaciones={publicaciones || []}
                resenas={resenas}
                servicios={servicios}
                resumenPerfil={resumenPerfil!}
                onSelectTab={handleChangeTab}
                onExploreProducts={handleExploreGuideProducts}
                onSelectGroupFromNav={(groupId: string) => {
                  setSelectedGroupIdFromNav(groupId);
                  setActiveTab("Productos");

                  if (informacionNegocio?.slugNegocio) {
                    const group = findGroupInTree(groupId, catalogGroupsTree);
                    if (group) {
                      navigateToProfileUrl(
                        buildProfileUrl(
                          informacionNegocio.slugNegocio,
                          "productos",
                          group.slug,
                        ),
                        "push",
                      );
                    }
                  }
                }}
                catalogPreloadData={catalogPreloadData}
              />
            ) : (
              <div className={premium.emptyOffer}>
                <FaStore aria-hidden="true" />
                <h2>Aún no hay oferta publicada</h2>
                <p>
                  Los productos, servicios y novedades de este negocio
                  aparecerán aquí.
                </p>
              </div>
            ))}

          {activeTab === "Publicaciones" && (
            <div className="flex flex-col items-center gap-3 text-base text-gray-700 sm:text-lg">
              <TabErrorBoundary
                fallback={
                  <div className="rounded-lg bg-gray-50 p-8 text-center text-gray-500">
                    <p className="mb-2">Error al cargar publicaciones.</p>
                    <button
                      onClick={() => window.location.reload()}
                      className="text-blue-600 underline hover:text-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      Recargar página
                    </button>
                  </div>
                }
              >
                {publicaciones.length > 0 ? (
                  <FeedPublicaciones publicaciones={publicaciones} />
                ) : (
                  <div className="flex flex-col items-center justify-center pb-8">
                    <p className="mb-2 text-center text-lg font-bold text-gray-800">
                      No hay publicaciones disponibles.
                    </p>
                    <Image
                      src="/imgs/no_publicaciones.png"
                      alt="No hay publicaciones disponibles"
                      width={500}
                      height={500}
                      className="mb-4 h-auto w-full max-w-xs object-contain md:max-w-md lg:max-w-lg"
                      loading="lazy"
                    />
                  </div>
                )}
              </TabErrorBoundary>
            </div>
          )}

          {activeTab === "Productos" && (
            <div className="flex w-full flex-col gap-4 text-gray-700">
              {navigationMode === "catalogGroups" &&
              catalogGroupsTree.length > 0 ? (
                catalogPreloadData?.isRestaurantMenuMode ? (
                  <RestaurantCatalogView
                    groupsTree={catalogGroupsTree}
                    negocioSlug={informacionNegocio?.slugNegocio || ""}
                    catalogProducts={productos}
                    initialGroupId={selectedGroupIdFromNav || undefined}
                    initialGroupProducts={
                      selectedGroupIdFromNav &&
                      selectedGroupIdFromNav ===
                        catalogPreloadData?.initialGroupId
                        ? catalogPreloadData?.initialGroupProducts
                        : undefined
                    }
                    guideContext={productGuideContext}
                    onGroupChange={handleCatalogGroupChange}
                    initialSectionId={retainedSectionId}
                    onSectionChange={handleCatalogSectionChange}
                  />
                ) : (
                  <CatalogGroupsPublicView
                    groupsTree={catalogGroupsTree}
                    negocioSlug={informacionNegocio?.slugNegocio || ""}
                    catalogProducts={productos}
                    initialGroupId={selectedGroupIdFromNav || undefined}
                    initialGroupProducts={
                      selectedGroupIdFromNav &&
                      selectedGroupIdFromNav ===
                        catalogPreloadData?.initialGroupId
                        ? catalogPreloadData?.initialGroupProducts
                        : undefined
                    }
                    guideContext={productGuideContext}
                    onGroupChange={handleCatalogGroupChange}
                    initialSectionId={retainedSectionId}
                    onSectionChange={handleCatalogSectionChange}
                  />
                )
              ) : productos.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-4">
                  <p className="mb-2 text-center text-lg font-bold text-gray-800">
                    No hay productos disponibles.
                  </p>
                  <Image
                    src="/imgs/no_productos.png"
                    alt="No hay productos disponibles"
                    width={500}
                    height={500}
                    className="mb-4 h-auto w-full max-w-xs object-contain md:max-w-md lg:max-w-lg"
                    loading="lazy"
                  />
                </div>
              ) : (
                <div className="mx-auto w-full max-w-[1560px] px-4 sm:px-6 lg:px-8 2xl:px-10">
                  <ProductGridWithSectionFilter
                    initialProducts={productos}
                    slug={informacionNegocio?.slugNegocio || ""}
                    guideContext={productGuideContext}
                    initialSectionId={retainedSectionId}
                    onSectionChange={handleCatalogSectionChange}
                    compactFilters
                    analyticsContext={{
                      negocioSlug: informacionNegocio?.slugNegocio || "",
                      navigationMode: "traditional",
                      source: "productos_tab",
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {activeTab === "Negocio" && (
            <div className="flex flex-col gap-4 text-gray-700">
              <h2 className="flex items-center justify-center gap-2 text-lg font-semibold text-gray-900 sm:text-3xl">
                <FaBriefcase className="text-xl text-yellow-600 sm:text-3xl" />
                Servicios del Negocio
              </h2>

              {loadingServicios ? (
                <div className="animate-pulse space-y-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div
                      key={i}
                      className="flex h-32 items-center rounded-lg bg-gray-200 p-4"
                    >
                      <div className="h-4 w-3/4 flex-1 rounded bg-gray-300" />
                      <div className="ml-4 h-16 w-16 rounded-full bg-gray-300" />
                    </div>
                  ))}
                </div>
              ) : serviciosError ? (
                <div role="alert" className={premium.emptyOffer}>
                  <h2>No pudimos cargar los servicios</h2>
                  <p>Comprueba tu conexión y vuelve a intentarlo.</p>
                  <button
                    type="button"
                    className="mt-3 min-h-11 rounded-xl border border-rose-200 px-4 font-semibold text-rose-800"
                    onClick={() => setServiciosRetry((value) => value + 1)}
                  >
                    Volver a intentar
                  </button>
                </div>
              ) : servicios.length > 0 ? (
                <div className="flex flex-col gap-6">
                  {servicios.map((servicio, idx) => (
                    <ServicioViewer
                      key={servicio.id || idx}
                      servicio={servicio}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center pb-8">
                  <p className="mb-2 text-center text-lg font-bold text-gray-800">
                    No hay servicios disponibles para este negocio.
                  </p>
                  <Image
                    src="/imgs/no_servicios.png"
                    alt="No hay servicios disponibles"
                    width={500}
                    height={500}
                    className="mb-4 h-auto w-full max-w-xs object-contain md:max-w-md lg:max-w-lg"
                    loading="lazy"
                  />
                </div>
              )}
            </div>
          )}

          {activeTab === "Reseñas" && (
            <div className="flex flex-col gap-4 text-gray-700">
              <h2 className="flex items-center justify-center gap-2 text-lg font-semibold text-gray-900 sm:text-3xl">
                <FaStar className="text-xl text-indigo-600 sm:text-3xl" />
                Reseñas del Negocio
              </h2>

              {resenas.length > 0 ? (
                <div className="grid grid-cols-1 gap-6 px-2 sm:grid-cols-2 sm:px-4 md:px-8 lg:grid-cols-3">
                  {resenas.map((resena, idx) => (
                    <ResenaProductoCard
                      key={resena.id || idx}
                      publicacion={resena}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center pb-8">
                  <p className="mb-2 text-center text-lg font-bold text-gray-800">
                    No hay reseñas disponibles para este negocio.
                  </p>
                  <Image
                    src="/imgs/no_resenas.png"
                    alt="No hay reseñas disponibles"
                    width={500}
                    height={500}
                    className="mb-4 h-auto w-full max-w-xs object-contain md:max-w-md lg:max-w-lg"
                    loading="lazy"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
