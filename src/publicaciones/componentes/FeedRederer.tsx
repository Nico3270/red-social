
"use client";

import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import Masonry from 'react-masonry-css';
import { FeedItem, ProductRedSocial, isBusinessItem, isProductItem, isPublicationItem, isServiceItem } from "@/feed/feed.interfaces";
import { ProductCard } from "@/ui/components/productos/ProductCard";
import { FaNewspaper, FaShoppingBag, FaTools, FaBuilding, FaCompass } from "react-icons/fa";
import Image from "next/image";
import { initialData } from "@/seed/seed";
import DiscoveryBusinessCard from "@/feed/componentes/DiscoveryBusinessCard";
import DiscoveryPublicationCard from "@/feed/componentes/DiscoveryPublicationCard";
import DiscoveryPulseModule, { DiscoveryPulseTone } from "@/feed/componentes/DiscoveryPulseModule";
import DiscoveryServiceCard from "@/feed/componentes/DiscoveryServiceCard";
import { useDiscoveryCategorySlot } from "@/ui/components/menu-section-bar/DiscoveryCategories";
import { distributeDesktopDiscovery, type DesktopDiscoveryPlan } from "@/feed/desktopDiscovery";
import desktop from "./desktopDiscovery.module.css";
import mobile from "./mobileFeed.module.css";
import { useActiveHorizontalItem } from "@/hooks/useActiveHorizontalItem";
import { groupFeedByLocation, getFeedItemTier } from "@/feed/geography";
import productModules from "./feedProductModules.module.css";

type FeedTab = "Para ti" | "Publicaciones" | "Productos" | "Servicios" | "Negocios";
type SupportType = "publication" | "business" | "service";
type SupportFeedItem = FeedItem;
type ProductFeedItem = FeedItem & { data: ProductRedSocial };

interface SupportPlan {
  size: number;
  preferred: SupportType[];
}

type CadenceSection =
  | {
      kind: "products";
      key: string;
      emphasis: "lead" | "flow";
      items: ProductFeedItem[];
    }
  | {
      kind: "pulse";
      key: string;
      tone: DiscoveryPulseTone;
      badge: string;
      title: string;
      description: string;
      items: SupportFeedItem[];
    };

interface FeedRendererProps {
  items: FeedItem[];
  hasMore: boolean;
  isLoadingNext: boolean;
  /** Only used by the centered completion indicator; pending/error sources are not exhausted. */
  isFeedSettled?: boolean;
  isInitialLoading?: boolean;
  hasSourceError?: boolean;
  socialState?: "loading" | "available" | "empty" | "error";
  onRetry?: () => void;
  traversalScope?: string;
  sentinelRef: React.RefCallback<HTMLDivElement>;
  activeTab: FeedTab;
  onTabChange: (tab: FeedTab) => void;
  discoveryContext: "home" | "category";
  categoriaSlug?: string;
  categoriaNombre?: string;
  categoriaIconName?: string;
  ciudad?: string;
  departamento?: string;
  productActionLayout?: "separate" | "split";
}

const SkeletonCard = React.memo(() => (
  <div className="bg-gray-50 rounded-xl shadow-sm p-4 mb-4 animate-pulse">
    <div className="h-40 bg-gradient-to-r from-gray-100 to-gray-200 rounded-lg mb-2" />
    <div className="h-4 bg-gray-100 rounded w-3/4 mb-2" />
    <div className="h-4 bg-gray-100 rounded w-1/2" />
  </div>
));

SkeletonCard.displayName = "SkeletonCard";

const PRODUCTOS_NEGOCIOS_BREAKPOINTS = {
  default: 4,
  1400: 3,
  1100: 2,
  768: 1,
} as const;

const PUBLICACIONES_SERVICIOS_BREAKPOINTS = {
  default: 4,
  1400: 3,
  1100: 2,
  768: 1,
} as const;

const MIXED_HOME_BREAKPOINTS = {
  default: 4,
  1480: 3,
  1100: 2,
  768: 1,
} as const;

const MIXED_CATEGORY_BREAKPOINTS = {
  default: 4,
  1480: 3,
  1100: 2,
  768: 1,
} as const;

const HOME_PRODUCT_PATTERN = [2, 2, 3] as const;
const CATEGORY_PRODUCT_PATTERN = [3, 2, 3] as const;

const HOME_SUPPORT_PATTERN: readonly SupportPlan[] = [
  { size: 1, preferred: ["publication", "business", "service"] },
  { size: 1, preferred: ["business", "publication", "service"] },
  { size: 2, preferred: ["publication", "business", "service"] },
] as const;

const CATEGORY_SUPPORT_PATTERN: readonly SupportPlan[] = [
  { size: 1, preferred: ["publication", "business", "service"] },
  { size: 1, preferred: ["business", "publication", "service"] },
] as const;

const SUPPORT_FALLBACK_ORDER: readonly SupportType[] = [
  "publication",
  "business",
  "service",
] as const;

const takeQueueItems = <T,>(queue: T[], count: number) => queue.splice(0, count);

const hasSupportItems = (queues: Record<SupportType, SupportFeedItem[]>) =>
  SUPPORT_FALLBACK_ORDER.some((type) => queues[type].length > 0);

const takeSupportItems = (
  queues: Record<SupportType, SupportFeedItem[]>,
  plan: SupportPlan,
) => {
  const picked: SupportFeedItem[] = [];

  const pullFromType = (type: SupportType) => {
    const item = queues[type].shift();
    if (item) {
      picked.push(item);
    }
  };

  plan.preferred.forEach((type) => {
    if (picked.length >= plan.size) return;
    pullFromType(type);
  });

  while (picked.length < plan.size && hasSupportItems(queues)) {
    const nextType = SUPPORT_FALLBACK_ORDER.find((type) => queues[type].length > 0);
    if (!nextType) break;
    pullFromType(nextType);
  }

  return picked;
};

const buildPulseMeta = (
  items: SupportFeedItem[],
  context: "home" | "category",
  categoriaNombre?: string,
) => {
  const hasPublication = items.some((item) => item.type === "publication");
  const hasBusiness = items.some((item) => item.type === "business");
  const hasService = items.some((item) => item.type === "service");
  const categoryLabel = categoriaNombre || "esta categoría";

  if (context === "home") {
    if (hasPublication && hasBusiness) {
      return {
        tone: "mixed" as const,
        badge: "Se mueve cerca",
        title: "Myckeo se siente vivo entre productos",
        description:
          "Intercalamos reseñas y negocios activos para que el scroll mantenga contexto local y energía social.",
      };
    }

    if (hasPublication) {
      return {
        tone: "social" as const,
        badge: "Pulso local",
        title: "Lo que la gente está compartiendo",
        description:
          "Un respiro social entre productos para que la experiencia se sienta más entretenida y menos catálogo puro.",
      };
    }

    if (hasBusiness) {
      return {
        tone: "business" as const,
        badge: "Negocio vivo",
        title: "Negocios que vale la pena abrir",
        description:
          "Perfiles activos para seguir explorando más allá del producto y descubrir quién se está moviendo cerca.",
      };
    }

    if (hasService) {
      return {
        tone: "service" as const,
        badge: "A la mano",
        title: "Servicios que suman utilidad al feed",
        description:
          "Entradas más puntuales para resolver necesidades concretas sin quitarle protagonismo al discovery comercial.",
      };
    }
  }

  if (hasPublication && hasBusiness) {
    return {
      tone: "mixed" as const,
      badge: "Pulso de categoría",
      title: `Lo que se mueve en ${categoryLabel}`,
      description:
        "Mantenemos viva la categoría con señales sociales y negocios activos, sin perder foco en producto.",
    };
  }

  if (hasPublication) {
    return {
      tone: "social" as const,
      badge: "Prueba social",
      title: `Lo que recomiendan en ${categoryLabel}`,
      description:
        "Una capa breve de reseñas y publicaciones para que la categoría no se sienta seca ni puramente catálogo.",
    };
  }

  if (hasBusiness) {
    return {
      tone: "business" as const,
      badge: "Negocios de la categoría",
      title: `Perfiles activos dentro de ${categoryLabel}`,
      description:
        "Negocios compactos que aportan contexto y continuidad al discovery de la categoría.",
    };
  }

  return {
    tone: "service" as const,
    badge: "Complemento útil",
    title: `Servicios relacionados con ${categoryLabel}`,
    description:
      "Un módulo breve para ampliar el tipo de soluciones visibles sin desviar el foco principal del feed.",
  };
};

const getProductClusterGridClass = (count: number) => {
  if (count >= 4) {
    return "grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4";
  }

  if (count === 3) {
    return "grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3";
  }

  if (count === 2) {
    return "mx-auto grid w-full max-w-5xl grid-cols-1 gap-3 md:grid-cols-2";
  }

  return "mx-auto grid w-full max-w-2xl grid-cols-1 gap-3";
};

const FeedRenderer: React.FC<FeedRendererProps> = ({
  items,
  hasMore,
  isLoadingNext,
  isFeedSettled = false,
  isInitialLoading = false,
  hasSourceError = false,
  socialState = "available",
  onRetry,
  traversalScope,
  sentinelRef,
  activeTab,
  onTabChange,
  discoveryContext,
  categoriaNombre,
  categoriaIconName,
  ciudad,
  departamento,
  productActionLayout = "separate",
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const tabsRailRef = useActiveHorizontalItem(activeTab);
  const [mounted, setMounted] = useState(false);
  const [isLayoutReady, setIsLayoutReady] = useState(false);
  const isCategoryFeed = discoveryContext === "category";

  const masonryWrapperRef = useRef<HTMLDivElement | null>(null);
  const resizeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const leadProductCount = isCategoryFeed ? 4 : 3;

  useEffect(() => setMounted(true), []);

  // Función mejorada para forzar relayout
  const forceRelayout = useCallback((delay = 0) => {
    if (resizeTimeoutRef.current) clearTimeout(resizeTimeoutRef.current);

    resizeTimeoutRef.current = setTimeout(() => {
      // Múltiples estrategias para forzar relayout
      window.dispatchEvent(new Event("resize"));

      // Segundo resize después de un breve delay
      setTimeout(() => window.dispatchEvent(new Event("resize")), 100);
    }, delay);
  }, []);

  const [wideDesktop, setWideDesktop] = useState(false);
  const [mobileViewport, setMobileViewport] = useState(false);
  const categorySlotRef = useDiscoveryCategorySlot();
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1280px)");
    const compact = window.matchMedia("(max-width: 768px)");
    const update = () => { setWideDesktop(media.matches); setMobileViewport(compact.matches); };
    update();
    media.addEventListener("change", update);
    compact.addEventListener("change", update);
    return () => { media.removeEventListener("change", update); compact.removeEventListener("change", update); };
  }, []);
  const desktopHome = discoveryContext === "home" && activeTab === "Para ti";
  const centeredHome = wideDesktop && discoveryContext === "home";

  const itemsPorTab = useMemo(() => {
    const filtrados = items.filter(item => {
      if (activeTab === "Productos" && !isProductItem(item)) return false;
      if (activeTab === "Servicios" && !isServiceItem(item)) return false;
      if (activeTab === "Negocios" && !isBusinessItem(item)) return false;
      if (activeTab === "Publicaciones" && !isPublicationItem(item)) return false;
      return true;
    });

    return filtrados;
  }, [items, activeTab]);

  const filteredItems = useMemo(() => {
    let filtered = itemsPorTab;

    if (selectedCategory && (activeTab === "Productos" || activeTab === "Negocios" || activeTab === "Servicios")) {
      filtered = filtered.filter(item => {
        if (isProductItem(item)) {
          return item.data.categoriaId === selectedCategory;
        }
        if (isBusinessItem(item)) {
          return item.data.categorias.includes(selectedCategory);
        }
        if (isServiceItem(item)) {
          return true;
        }
        return true;
      });
    }


    return filtered;
  }, [itemsPorTab, activeTab, selectedCategory]);

  const desktopScope = JSON.stringify([ciudad, departamento, discoveryContext, activeTab, traversalScope]);
  // A local empty-source notice remains truthful when later geographic tiers
  // open, and keeping its box avoids moving already exposed cards on arrival.
  const emptySocialNotice = useRef({ scope: desktopScope, show: false });
  if (emptySocialNotice.current.scope !== desktopScope) emptySocialNotice.current = { scope: desktopScope, show: false };
  if (!isInitialLoading && socialState === "empty") emptySocialNotice.current.show = true;
  const previousDesktop = useRef<{ scope: string; plans: Map<number, DesktopDiscoveryPlan> }>({ scope: "", plans: new Map() });
  const desktopGroups = useMemo(() => {
    if (!desktopHome || isInitialLoading) return [];
    return groupFeedByLocation(filteredItems, { ciudad, departamento }).map(group => {
      const tier = getFeedItemTier(group[0], { ciudad, departamento });
      const previous = previousDesktop.current.scope === desktopScope ? previousDesktop.current.plans.get(tier) : undefined;
      return { tier, plan: distributeDesktopDiscovery(group, previous) };
    });
  }, [desktopHome, desktopScope, filteredItems, ciudad, departamento, isInitialLoading]);
  useEffect(() => {
    previousDesktop.current = { scope: desktopScope, plans: new Map(desktopGroups.map(group => [group.tier, group.plan])) };
  }, [desktopGroups, desktopScope]);

  const cadenceSections = useMemo<CadenceSection[]>(() => {
    if (activeTab !== "Para ti") return [];

    return groupFeedByLocation(filteredItems, { ciudad, departamento }).flatMap((group, tierIndex) => {
      const productQueue = group.filter(isProductItem);
      const supportQueues: Record<SupportType, SupportFeedItem[]> = {
        publication: group.filter(
          (item): item is SupportFeedItem => isPublicationItem(item),
        ),
        business: group.filter(
          (item): item is SupportFeedItem => isBusinessItem(item),
        ),
        service: group.filter(
          (item): item is SupportFeedItem => isServiceItem(item),
        ),
      };

      const productPattern = isCategoryFeed
        ? CATEGORY_PRODUCT_PATTERN
        : HOME_PRODUCT_PATTERN;
      const supportPattern = isCategoryFeed
        ? CATEGORY_SUPPORT_PATTERN
        : HOME_SUPPORT_PATTERN;
      const sections: CadenceSection[] = [];
      const pushSupportSection = (patternIndex: number) => {
        if (!hasSupportItems(supportQueues)) {
          return patternIndex;
        }

        const supportPlan = supportPattern[patternIndex % supportPattern.length];
        const supportItems = takeSupportItems(supportQueues, supportPlan);

        if (supportItems.length === 0) {
          return patternIndex;
        }

        sections.push({
          kind: "pulse",
          key: `pulse-${sections.length}`,
          ...buildPulseMeta(supportItems, discoveryContext, categoriaNombre),
          items: supportItems,
        });

        return patternIndex + 1;
      };

      const leadItems = takeQueueItems(productQueue, leadProductCount);
      if (leadItems.length > 0) {
        sections.push({
          kind: "products",
          key: "products-lead",
          emphasis: "lead",
          items: leadItems,
        });
      }

      let productPatternIndex = 0;
      let supportPatternIndex = 0;

      if (!isCategoryFeed && leadItems.length > 0) {
        supportPatternIndex = pushSupportSection(supportPatternIndex);
      }

      while (productQueue.length > 0 || hasSupportItems(supportQueues)) {
        const productCount = productPattern[productPatternIndex % productPattern.length];
        const productItems = takeQueueItems(productQueue, productCount);

        if (productItems.length > 0) {
          sections.push({
            kind: "products",
            key: `products-${sections.length}`,
            emphasis: "flow",
            items: productItems,
          });
          productPatternIndex += 1;
        }

        if (!hasSupportItems(supportQueues)) {
          if (productItems.length === 0) break;
          continue;
        }

        if (productItems.length === 0 && productQueue.length > 0) {
          continue;
        }

        supportPatternIndex = pushSupportSection(supportPatternIndex);

        if (productItems.length === 0 && !hasSupportItems(supportQueues)) {
          break;
        }
      }

      return sections.map(section => ({ ...section, key: `tier-${tierIndex}-${section.key}` }));
    });
  }, [activeTab, categoriaNombre, discoveryContext, filteredItems, isCategoryFeed, leadProductCount, ciudad, departamento]);

  // Efecto principal para manejar cambios de tab y relayout
  useEffect(() => {
    if (!mounted) return;

    const handleTabChange = async () => {
      setIsLayoutReady(false);

      // Forzar re-mount del componente Masonry
      await new Promise(resolve => setTimeout(resolve, 100));

      forceRelayout(0);

      await new Promise(resolve => setTimeout(resolve, 300));
      setIsLayoutReady(true);
      forceRelayout(100);
    };

    handleTabChange();
  }, [activeTab, mounted, forceRelayout]);

  // Efecto específico para manejar imágenes
  useEffect(() => {
    if (activeTab === "Para ti") return;
    if (!masonryWrapperRef.current || !isLayoutReady) return;

    let loaded = 0;
    const imgs = Array.from(masonryWrapperRef.current.querySelectorAll("img"));

    if (imgs.length === 0) {
      forceRelayout(100);
      return;
    }

    const checkAllLoaded = () => {
      loaded += 1;
      if (loaded >= imgs.length) {
        forceRelayout(50);

        // Verificación adicional después de que todas las imágenes se carguen
        setTimeout(() => {
          const newImgs = Array.from(masonryWrapperRef.current?.querySelectorAll("img") || []);
          const allComplete = newImgs.every(img => img.complete);
          if (allComplete) {
            forceRelayout(0);
          }
        }, 200);
      }
    };

    imgs.forEach((img) => {
      if (img.complete) {
        checkAllLoaded();
      } else {
        img.addEventListener("load", checkAllLoaded);
        img.addEventListener("error", checkAllLoaded);
      }
    });

    return () => {
      imgs.forEach((img) => {
        img.removeEventListener("load", checkAllLoaded);
        img.removeEventListener("error", checkAllLoaded);
      });
    };
  }, [activeTab, filteredItems, isLayoutReady, forceRelayout]);

  // Cleanup de timeouts
  useEffect(() => {
    return () => {
      if (resizeTimeoutRef.current) clearTimeout(resizeTimeoutRef.current);
    };
  }, []);

  const tabs = useMemo(() => {
    if (isCategoryFeed) {
      return [
        { label: "Productos" as const, icon: <FaShoppingBag className="text-green-600" /> },
        { label: "Para ti" as const, icon: <FaCompass className="text-sky-600" /> },
        { label: "Negocios" as const, icon: <FaBuilding className="text-purple-600" /> },
        { label: "Publicaciones" as const, icon: <FaNewspaper className="text-blue-600" /> },
        { label: "Servicios" as const, icon: <FaTools className="text-orange-600" /> },
      ];
    }

    return [
      { label: "Para ti" as const, icon: <FaCompass className="text-sky-600" /> },
      { label: "Productos" as const, icon: <FaShoppingBag className="text-green-600" /> },
      { label: "Negocios" as const, icon: <FaBuilding className="text-purple-600" /> },
      { label: "Publicaciones" as const, icon: <FaNewspaper className="text-blue-600" /> },
      { label: "Servicios" as const, icon: <FaTools className="text-orange-600" /> },
    ];
  }, [isCategoryFeed]);

  const todasCategorias = useMemo(() => initialData.categorias.filter(cat => cat.isActive), []);

  const categoriasDisponibles = useMemo(() => {
    if (activeTab === "Publicaciones" || activeTab === "Para ti") return [];

    const catIds = new Set<string>();

    itemsPorTab.forEach(item => {
      if (isProductItem(item)) {
        catIds.add(item.data.categoriaId);
      } else if (isBusinessItem(item)) {
        item.data.categorias.forEach(catId => catIds.add(catId));
      } else if (isServiceItem(item)) {
        // Para servicios futuros
      }
    });

    return todasCategorias
      .filter(cat => catIds.has(cat.id))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [itemsPorTab, todasCategorias, activeTab]);

  const breakpointCols = useMemo(() => {
    if (centeredHome && activeTab === "Publicaciones") return 2;
    if (activeTab === "Productos" || activeTab === "Negocios") {
      return PRODUCTOS_NEGOCIOS_BREAKPOINTS;
    }

    if (activeTab === "Para ti") {
      return isCategoryFeed ? MIXED_CATEGORY_BREAKPOINTS : MIXED_HOME_BREAKPOINTS;
    }

    return PUBLICACIONES_SERVICIOS_BREAKPOINTS;
  }, [activeTab, isCategoryFeed, centeredHome]);

  const renderCardContent = (item: FeedItem, desktopPresentation = false, compactBusiness = false) => {
    if (!item) return null;

    if (isProductItem(item)) return <ProductCard product={item.data} variant="feed" feedActionLayout={productActionLayout} desktopCompact={desktopPresentation} />;
    if (isServiceItem(item)) return <DiscoveryServiceCard servicio={item.data} />;
    if (isBusinessItem(item)) return <DiscoveryBusinessCard business={item.data} compact={compactBusiness} />;
    if (isPublicationItem(item)) return <DiscoveryPublicationCard publicacion={item.data} presentation={desktopPresentation ? "desktop" : "default"} />;

    return null;
  };

  const renderDesktopFeed = () => (
    <div className={desktop.tiers}>
      {desktopGroups.map(({ tier, plan: { main, side } }) => {
        const label = tier === 0 ? `En ${ciudad || "tu ciudad"}`
          : tier === 1 ? `Más ciudades de ${departamento || "tu departamento"}` : "Otras ciudades del país";
        return (
          <section key={tier} data-desktop-tier={tier} aria-label={label} className={desktop.tier}>
            {tier > 0 && <h2 className={desktop.tierTitle}>{label}</h2>}
            <div className={desktop.columns}>
              <div className={desktop.main}>
                {main.map(block => (
                  <div key={`${block.items[0].type}-${block.items[0].id}`} className={block.kind === "commerce" ? desktop.commerce : desktop.publication}>

                    {block.items.map(item => (
                      <div key={`${item.type}-${item.id}`} data-feed-item-key={`${item.type}-${item.id}`} className={desktop.item}>
                        {renderCardContent(item, wideDesktop)}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
              {side.length > 0 && (
                <aside className={desktop.side} aria-label={`Para descubrir · ${label}`}><h2 className={desktop.sideTitle}>Para descubrir</h2>
                  {side.map(item => (
                    <div key={`${item.type}-${item.id}`} data-feed-item-key={`${item.type}-${item.id}`} className={desktop.item}>
                      {renderCardContent(item, wideDesktop)}
                    </div>
                  ))}
                </aside>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );

  const renderCadenceFeed = () => {
    if (activeTab !== "Para ti" || cadenceSections.length === 0) return null;

    const renderPulseSection = (
      section: Extract<CadenceSection, { kind: "pulse" }>,
      sectionIndex: number,
    ) => (
      <DiscoveryPulseModule
        key={section.key}
        badge={section.badge}
        title={section.title}
        description={section.description}
        tone={section.tone}
        city={ciudad}
        itemCount={section.items.length}
      >
        {section.items.map((item, itemIndex) => (
          <motion.div
            key={`${section.key}-${item.id}`}
            data-feed-item-key={`${item.type}-${item.id}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.22,
              delay: Math.min((sectionIndex + itemIndex) * 0.025, 0.16),
              ease: "easeOut",
            }}
          >
            {renderCardContent(item)}
          </motion.div>
        ))}
      </DiscoveryPulseModule>
    );

    const renderedSections: React.ReactNode[] = [];

    for (let sectionIndex = 0; sectionIndex < cadenceSections.length; sectionIndex += 1) {
      const section = cadenceSections[sectionIndex];

      if (section.kind === "products") {
        renderedSections.push(
          <section
            key={section.key}
            data-product-module
            className={`mb-4 ${productModules.module} ${section.items.length === 1 ? productModules.single : ""}`}
          >
            <div className={`${getProductClusterGridClass(section.items.length)} ${productModules.grid}`}>
              {section.items.map((item, itemIndex) => (
                <motion.div
                  key={item.id}
                  data-feed-item-key={`${item.type}-${item.id}`}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.25,
                    delay: Math.min((sectionIndex + itemIndex) * 0.03, 0.18),
                    ease: "easeOut",
                  }}
                  className="h-full"
                >
                  {renderCardContent(item)}
                </motion.div>
              ))}
            </div>
          </section>
        );

        continue;
      }

      const pulseSections = [section];
      let nextSectionIndex = sectionIndex + 1;

      while (nextSectionIndex < cadenceSections.length) {
        const nextSection = cadenceSections[nextSectionIndex];
        if (nextSection.kind !== "pulse" || nextSection.key.split("-")[1] !== section.key.split("-")[1]) break;

        pulseSections.push(nextSection);
        nextSectionIndex += 1;
      }

      if (pulseSections.length === 1) {
        renderedSections.push(
          <div key={`${section.key}-compact`} className="xl:mx-auto xl:max-w-5xl 2xl:max-w-6xl">
            {renderPulseSection(section, sectionIndex)}
          </div>
        );
      } else {
        renderedSections.push(
          <div
            key={`${section.key}-mosaic`}
            className="xl:mx-auto xl:max-w-6xl xl:columns-2 xl:gap-4"
          >
            {pulseSections.map((pulseSection, pulseOffset) => (
              <div key={`${pulseSection.key}-column`} className="xl:break-inside-avoid">
                {renderPulseSection(pulseSection, sectionIndex + pulseOffset)}
              </div>
            ))}
          </div>
        );
      }

      sectionIndex = nextSectionIndex - 1;
    }

    return renderedSections;
  };

  useEffect(() => {
    setSelectedCategory(null);
  }, [activeTab]);

  const placeholderImages: Record<FeedTab, string> = {
    "Para ti": "/imgs/no_publicaciones.png",
    "Publicaciones": "/imgs/no_publicaciones.png",
    "Productos": "/imgs/no_productos.png",
    "Servicios": "/imgs/no_servicios.png",
    "Negocios": "/imgs/no_negocios.png",
  };

  const renderDiscoveryIntro = () => {

    return (
      <div className="mb-2 flex min-w-0 flex-wrap items-center gap-2 px-1">
        {isCategoryFeed && (
          <Image
            src={categoriaIconName ? `/imgs/iconos/${categoriaIconName}` : "/imgs/iconos/placeholder.png"}
            alt=""
            width={28}
            height={28}
            className="shrink-0 object-contain"
          />
        )}
        <h1 className="min-w-0 text-base font-semibold text-slate-900 [overflow-wrap:anywhere]">
          {isCategoryFeed ? categoriaNombre || "Explora esta categoría" : ciudad ? `Descubre en ${ciudad}` : "Descubre en Myckeo"}
        </h1>
        {isCategoryFeed && (
          <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium text-sky-700">
            Volver a explorar
          </Link>
        )}
      </div>
    );
  };

  const renderCategoryFilter = () => {
    if (isCategoryFeed || activeTab === "Publicaciones" || activeTab === "Para ti" || categoriasDisponibles.length === 0) return null;

    return (
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex overflow-x-auto justify-around gap-2 p-2 bg-white shadow-md rounded-xl mb-4"
      >
        <button
          onClick={() => setSelectedCategory(null)}
          className={`flex flex-col items-center justify-center px-3 py-2 rounded-xl transition-colors ${!selectedCategory ? "bg-blue-50 text-blue-600 shadow-sm" : "hover:bg-gray-100 text-gray-600"
            }`}
          aria-label="Mostrar todas las categorías"
        >
          <span className="text-xs font-medium">Todas</span>
        </button>

        {categoriasDisponibles.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(isSelected ? null : cat.id)}
              className={`flex flex-col items-center justify-center px-3 py-2 rounded-xl transition-colors ${isSelected ? "bg-blue-50 text-blue-600 shadow-sm" : "hover:bg-gray-100 text-gray-600"
                }`}
              aria-label={`Filtrar por ${cat.nombre}`}
            >
              <div className={`w-6 h-6 rounded-full flex items-center justify-center mb-1 overflow-hidden ${isSelected ? "bg-blue-100 border-2 border-blue-300" : "bg-gray-100"
                }`}>
                <Image
                  src={`/imgs/iconos/${cat.iconName}`}
                  alt={cat.nombre}
                  width={24}
                  height={24}
                  className="w-full h-full object-contain"
                  loading="lazy"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = "/imgs/iconos/placeholder.png";
                  }}
                />
              </div>
              <span className="text-xs font-medium text-center whitespace-normal">{cat.nombre}</span>
            </button>
          );
        })}
      </motion.div>
    );
  };

  return (
    <div data-mobile-feed={mobileViewport || undefined} data-centered-discovery={centeredHome || undefined} data-desktop-discovery={desktopHome || undefined} className={`${mobile.scope} min-h-screen w-full bg-gray-50 px-1 py-2 sm:px-2 sm:py-4 lg:px-6 xl:px-12 ${discoveryContext === "home" ? desktop.scope : ""}`}>
      <div className={desktop.intro}>{renderDiscoveryIntro()}</div>

      <div data-discovery-navigation={centeredHome || undefined} className={desktop.navigation}>
      {centeredHome && <h2 className={desktop.navigationTitle}>Explorar</h2>}
      <motion.div
        ref={tabsRailRef}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={`mx-auto mb-3 flex w-full overflow-x-auto rounded-xl border border-gray-200 bg-white px-1 lg:justify-around ${desktop.tabs} ${mobile.tabs}`}
      >
        {tabs.map((tab) => (
          <button
            key={tab.label}
            onClick={() => onTabChange(tab.label)}
            className={`relative flex shrink-0 items-center justify-center gap-2 whitespace-nowrap min-h-11
                  px-3 py-2 font-medium text-sm transition-all
                  duration-300 rounded-xl
                  ${activeTab === tab.label
                ? "text-sky-700 bg-sky-50 font-semibold"
                : "text-gray-700 hover:text-gray-900 hover:bg-slate-100"
              }
                  focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-opacity-50`}
            aria-label={`Cambiar a pestaña ${tab.label}`}
            data-active={activeTab === tab.label}
            aria-pressed={activeTab === tab.label}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </motion.div>

      {centeredHome && <div ref={categorySlotRef} data-category-slot />}
      </div>

      <div className={desktop.feedContent}>
      {renderCategoryFilter()}
      {activeTab === "Para ti" && !isInitialLoading && emptySocialNotice.current.show && <p className={desktop.sourceNotice}>No hay publicaciones disponibles en {ciudad || "este ámbito"}. Puedes seguir descubriendo su oferta.</p>}

      <motion.div
        key={`${activeTab}-${selectedCategory}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2, ease: "easeInOut" }}
        style={{ minHeight: isLayoutReady ? 'auto' : '400px' }}
      >
        {isInitialLoading ? (
          <div role="status" className={desktop.loading}>Cargando contenido de tu ciudad…</div>
        ) : !mounted ? (
          <div className="text-center py-4 text-gray-400">Cargando…</div>
        ) : mobileViewport && filteredItems.length === 0 && !isLoadingNext && !isFeedSettled ? (
          <div className={mobile.incomplete} data-feed-unresolved role="note">El feed aún no está disponible. Puedes explorar otra pestaña o cambiar de ciudad.</div>
        ) : filteredItems.length === 0 && !isLoadingNext && !hasSourceError ? (
          <div className={`${mobile.empty} flex flex-col items-center justify-center py-8`}>
            <p className="text-center text-gray-800 font-bold mb-4 text-lg sm:text-2xl">
              {activeTab === "Para ti"
                ? "Aun no encontramos contenido ideal para ti"
                : `No hay ${activeTab.toLowerCase()} disponibles`}
              {selectedCategory
                ? ` en la categoría "${categoriasDisponibles.find(cat => cat.id === selectedCategory)
                  ?.nombre || "seleccionada"
                }"`
                : ""}
              .
            </p>
            <Image
              src={placeholderImages[activeTab]}
              alt={`No hay ${activeTab.toLowerCase()} disponibles`}
              width={500}
              height={500}
              className="max-w-xs md:max-w-md lg:max-w-lg w-full h-auto object-contain mb-4"
              loading="lazy"

            />

          </div>
        ) : (
          <>
            {activeTab === "Para ti" ? (
              desktopHome ? renderDesktopFeed() : renderCadenceFeed()
            ) : (
              <div ref={masonryWrapperRef} className="w-full">
                {groupFeedByLocation(filteredItems, {
                    ciudad,
                    departamento,
                  }).map((group) => {
                    const tier = getFeedItemTier(group[0], {
                      ciudad,
                      departamento,
                    });
                    const listing =
                      activeTab === "Negocios" || activeTab === "Servicios";
                    const products = activeTab === "Productos";
                    return (
                      <section
                        key={`${tier}-${activeTab}`}
                        data-listing-tier={tier}
                        className={desktop.listingTier}
                      >
                        {tier > 0 && (
                          <h2 className={desktop.tierTitle}>
                            {tier === 1
                              ? `Más ciudades de ${departamento || "tu departamento"}`
                              : "Otras ciudades del país"}
                          </h2>
                        )}
                        {listing || products ? (
                          <div
                            className={
                              products
                                ? desktop.productListing
                                : desktop.directoryListing
                            }
                            data-sparse={
                              (listing && group.length <= 2) || undefined
                            }
                          >
                            {group.map((item) => (
                              <div
                                key={`${item.type}-${item.id}`}
                                data-feed-item-key={`${item.type}-${item.id}`}
                                className={desktop.item}
                              >
                                {renderCardContent(
                                  item,
                                  false,
                                  listing && group.length <= 2,
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <Masonry
                            key={`${tier}-${activeTab}`}
                            breakpointCols={breakpointCols}
                            className="masonry-container flex w-auto -ml-0 lg:-ml-2"
                            columnClassName="masonry-column pl-0 md:px-2 bg-clip-padding"
                          >
                            {group.map((item, index) => (
                              <motion.div
                                key={`${item.type}-${item.id}`}
                                data-feed-item-key={`${item.type}-${item.id}`}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                  duration: 0.3,
                                  delay: index * 0.05,
                                  ease: "easeOut",
                                }}
                                className={`motion-transition ${isProductItem(item) ? "mb-4" : "mb-3"} transition-transform duration-200`}
                              >
                                {renderCardContent(item)}
                              </motion.div>
                            ))}
                          </Masonry>
                        )}
                      </section>
                    );
                  })}
              </div>
            )}
          </>
        )}
      </motion.div>

      {/* Append late errors below existing cards to preserve exposed positions. */}
      {hasSourceError && <div className={desktop.sourceNotice} role="alert">No pudimos cargar {socialState === "error" ? "las publicaciones" : "parte del contenido"}. <button type="button" onClick={onRetry}>Volver a intentar</button></div>}

      {isLoadingNext && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mt-4">
          {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      )}

      {!hasSourceError && !hasMore && !isLoadingNext && filteredItems.length > 0 && (!(centeredHome || mobileViewport) || isFeedSettled) && (
        mobileViewport ? (
          <div role="status" data-mobile-feed-complete className={mobile.complete}>Estás al día. Sigue explorando productos y negocios</div>
        ) : centeredHome ? (
          <div role="status" data-feed-complete className={desktop.complete}>
            Estás al día. Sigue explorando productos y negocios
          </div>
        ) : (
        <div className="flex flex-col items-center justify-center py-8">
          <Image
            src={placeholderImages[activeTab]}
            alt={`No hay más ${activeTab.toLowerCase()}`}
            width={300}
            height={300}
            className="max-w-xs md:max-w-md lg:max-w-lg w-full h-auto object-contain mb-4"
            loading="lazy"

          />
          <p className="text-center text-gray-500 font-light">
            No hay más {activeTab.toLowerCase()}.
          </p>
        </div>
        )
      )}

      <div ref={sentinelRef} data-feed-sentinel className="h-1" />
      </div>
    </div>
  );
};

export default FeedRenderer;
