"use client";

import { usePreferencesStore } from "@/store/preferences/preferences-store";
import { useSession } from "next-auth/react";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { getFollowedBusinesses } from "../actions/getFollowedBusinesses";
import { FeedItem, FeedQueryParams, FeedResponse } from "../feed.interfaces";
import { useInfiniteQuery } from "@tanstack/react-query";
import { getFeedDataByType } from "../actions/getFeedData";
import { getFeedDataByCategory } from "../actions/getFeedDataByCategory";
import { InfiniteData } from "@tanstack/react-query";
import { useInView } from "react-intersection-observer";
import { toast } from "sonner";
import FeedRenderer from "@/publicaciones/componentes/FeedRederer";
import { pruneSeenHistory } from "../seenHistory";
import {
  withFeedDeadline,
  isInitialCompositionReady,
} from "../initialComposition";
import { useFeedExposure } from "./useFeedExposure";
import { useUserLocation } from "@/hooks/useUserLocation"; // ← NUEVO: Hook de ubicación
import { buildDiscoveryFeed, dedupeFeedItems } from "../feedForYou";
import {
  availableDiscoveryTier,
  getFeedItemTier,
  groupFeedByLocation,
} from "../geography";

// EXTENSIÓN: Agrega categoriaSlug a params (para temático futuro)
interface ExtendedFeedQueryParams extends FeedQueryParams {
  userId?: string | null;
  categoriaSlug?: string;
  userLat?: number | null; // ← NUEVO
  userLong?: number | null; // ← NUEVO
  allowSeenReplay?: boolean;
}

// Props opcionales (default vacío para compatibilidad global)
interface FeedComponentProps {
  categoriaSlug?: string;
  categoriaNombre?: string;
  categoriaIconName?: string;
  discoveryContext?: "home" | "category";
}

type BackendExtendedParams = ExtendedFeedQueryParams & {
  categoriaSlug: string;
  cursor?: string;
};

type FeedTab =
  | "Para ti"
  | "Publicaciones"
  | "Productos"
  | "Servicios"
  | "Negocios";

const getDefaultTabForContext = (context: "home" | "category"): FeedTab =>
  context === "category" ? "Productos" : "Para ti";

export default function FeedComponent({
  categoriaSlug,
  categoriaNombre,
  categoriaIconName,
  discoveryContext,
}: FeedComponentProps = {}) {
  const { data: session } = useSession();
  const {
    ciudad,
    departamento,
    preferencias,
    secciones,
    userLat,
    userLong,
    addSeenId,
  } = usePreferencesStore();
  const [followedBusinessIds, setFollowedBusinessIds] = useState<string[]>([]);
  const resolvedDiscoveryContext =
    discoveryContext ?? (categoriaSlug ? "category" : "home");
  const [activeTab, setActiveTab] = useState<FeedTab>(() =>
    getDefaultTabForContext(resolvedDiscoveryContext),
  );
  const feedRoot = useRef<HTMLDivElement>(null);
  // A fixed history snapshot for this traversal: newly exposed cards must not
  // become exclusions for its pending buffers or a sibling source.
  const historyScope = JSON.stringify([
    categoriaSlug,
    resolvedDiscoveryContext,
    ciudad,
    departamento,
    activeTab,
    session?.user?.id,
    userLat,
    userLong,
    preferencias,
    secciones,
    followedBusinessIds,
  ]);
  const historyRef = useRef<{ scope: string; ids: string[] }>({
    scope: "",
    ids: [],
  });
  if (historyRef.current.scope !== historyScope)
    historyRef.current = {
      scope: historyScope,
      ids: pruneSeenHistory(usePreferencesStore.getState().seenHistory).map(
        (entry) => entry.id,
      ),
    };
  const historySnapshot = historyRef.current.ids;

  // ← NUEVO: Ejecuta detección de ubicación en background
  useUserLocation();

  // Params: Incluye lat/long si disponibles
  const params = useMemo<ExtendedFeedQueryParams | null>(() => {
    if (!ciudad) return null;
    const baseParams: ExtendedFeedQueryParams = {
      ciudad,
      departamento,
      preferencias,
      secciones,
      followedBusinessIds,
      limit: activeTab === "Para ti" ? 10 : 20,
      seenIds: historySnapshot,
      allowSeenReplay: true,
      userId: session?.user?.id || null,
      userLat: userLat ?? undefined,
      userLong: userLong ?? undefined,
    };
    return categoriaSlug ? { ...baseParams, categoriaSlug } : baseParams;
  }, [
    ciudad,
    departamento,
    preferencias,
    secciones,
    followedBusinessIds,
    activeTab,
    historySnapshot,
    session?.user?.id,
    categoriaSlug,
    userLat,
    userLong,
  ]);

  // Carga follows
  useEffect(() => {
    async function loadFollows() {
      if (session?.user?.id) {
        try {
          const { followedBusinessIds: ids } = await getFollowedBusinesses();
          setFollowedBusinessIds(ids || []);
        } catch (error) {
          console.error("Error al cargar follows:", error);
          toast.error("Error al cargar negocios seguidos. Intenta de nuevo.");
        }
      }
    }
    loadFollows();
  }, [session]);

  // Toast si no hay ciudad (fallback Bogotá ya manejado en hook)
  useEffect(() => {
    if (!ciudad && params === null) {
      toast.info("Configura tu ciudad en preferencias para ver feeds locales.");
    }
  }, [ciudad, params]);

  useEffect(() => {
    setActiveTab(getDefaultTabForContext(resolvedDiscoveryContext));
  }, [categoriaSlug, resolvedDiscoveryContext]);

  // Helpers (sin cambios)
  const getQueryKey = useCallback(
    (type: string) =>
      [
        "feed-v2-" + type,
        categoriaSlug || "global",
        ciudad || "sin-ciudad",
        departamento || "sin-departamento",
        session?.user?.id || "anon",
        userLat ?? "sin-lat",
        userLong ?? "sin-long",
        preferencias.join("|"),
        secciones.join("|"),
        followedBusinessIds.join("|"),
        activeTab === "Para ti" ? "for-you" : "single-tab",
      ] as const,
    [
      categoriaSlug,
      ciudad,
      departamento,
      session?.user?.id,
      userLat,
      userLong,
      preferencias,
      secciones,
      followedBusinessIds,
      activeTab,
    ],
  );

  const getQueryFn = useCallback(
    (type: "publications" | "products" | "services" | "businesses") =>
      async ({ pageParam }: { pageParam?: string }) => {
        if (!params) throw new Error("Params no listos");
        const queryParams = { ...params, cursor: pageParam };
        if (process.env.NODE_ENV === "development") {
          console.log(
            `🔍 Fetching ${type} with cursor: ${pageParam || "initial"}, seenIds len: ${queryParams.seenIds.length}`,
          );
        }
        return withFeedDeadline(
          categoriaSlug
            ? getFeedDataByCategory(type, {
                ...queryParams,
                categoriaSlug,
              } as BackendExtendedParams)
            : getFeedDataByType(type, queryParams),
        );
      },
    [params, categoriaSlug],
  );

  type FlexibleQueryKey = ReturnType<typeof getQueryKey>;

  const publicationsQuery = useInfiniteQuery<
    FeedResponse,
    Error,
    InfiniteData<FeedResponse>,
    FlexibleQueryKey,
    string | undefined
  >({
    queryKey: getQueryKey("publicaciones"),
    queryFn: getQueryFn("publications"),
    enabled:
      !!params && (activeTab === "Para ti" || activeTab === "Publicaciones"),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: undefined,
    staleTime: categoriaSlug ? 2 * 60 * 1000 : 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: false,
    structuralSharing: false,
  });

  const productsQuery = useInfiniteQuery<
    FeedResponse,
    Error,
    InfiniteData<FeedResponse>,
    FlexibleQueryKey,
    string | undefined
  >({
    queryKey: getQueryKey("productos"),
    queryFn: getQueryFn("products"),
    enabled: !!params && (activeTab === "Para ti" || activeTab === "Productos"),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: undefined,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    retry: false,
    structuralSharing: false,
  });

  const servicesQuery = useInfiniteQuery<
    FeedResponse,
    Error,
    InfiniteData<FeedResponse>,
    FlexibleQueryKey,
    string | undefined
  >({
    queryKey: getQueryKey("servicios"),
    queryFn: getQueryFn("services"),
    enabled: !!params && (activeTab === "Para ti" || activeTab === "Servicios"),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: undefined,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    retry: false,
    structuralSharing: false,
  });

  const businessesQuery = useInfiniteQuery<
    FeedResponse,
    Error,
    InfiniteData<FeedResponse>,
    FlexibleQueryKey,
    string | undefined
  >({
    queryKey: getQueryKey("negocios"),
    queryFn: getQueryFn("businesses"),
    enabled: !!params && (activeTab === "Para ti" || activeTab === "Negocios"),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: undefined,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    retry: false,
    structuralSharing: false,
  });

  const queries = useMemo(
    () => ({
      "Para ti": publicationsQuery,
      Publicaciones: publicationsQuery,
      Productos: productsQuery,
      Servicios: servicesQuery,
      Negocios: businessesQuery,
    }),
    [publicationsQuery, productsQuery, servicesQuery, businessesQuery],
  );

  const { ref: sentinelRef, inView } = useInView({
    threshold: 0,
    rootMargin: "200px",
  });

  const canContinue = (
    activeTab === "Para ti"
      ? [publicationsQuery, productsQuery, servicesQuery, businessesQuery]
      : [queries[activeTab]]
  ).every((query) => !query.isPending && !query.isFetching);
  useEffect(() => {
    if (!inView || !canContinue) return;
    // IO can still describe the loading placeholder during this commit. Read
    // the current sentinel before requesting a continuation after layout grows.
    const sentinel = feedRoot.current?.querySelector("[data-feed-sentinel]");
    if (
      !sentinel ||
      sentinel.getBoundingClientRect().top > window.innerHeight + 200
    )
      return;

    if (activeTab === "Para ti") {
      const nextCandidates = [
        { label: "Publicaciones" as const, query: publicationsQuery },
        { label: "Productos" as const, query: productsQuery },
        { label: "Servicios" as const, query: servicesQuery },
        { label: "Negocios" as const, query: businessesQuery },
      ]
        .map((entry) => ({
          ...entry,
          nextTier: entry.query.data?.pages.at(-1)?.nextTier ?? 0,
          itemCount:
            entry.query.data?.pages.flatMap((page) => page.items).length ?? 0,
        }))
        .filter(
          (entry) => entry.query.hasNextPage && !entry.query.isFetchingNextPage,
        )
        .sort((a, b) => a.nextTier - b.nextTier || a.itemCount - b.itemCount);

      if (nextCandidates.length > 0) {
        void nextCandidates[0].query.fetchNextPage();
      }
      return;
    }

    const currentQuery = queries[activeTab];
    if (currentQuery.hasNextPage && !currentQuery.isFetchingNextPage) {
      void currentQuery.fetchNextPage();
    }
  }, [
    activeTab,
    businessesQuery,
    inView,
    canContinue,
    productsQuery,
    publicationsQuery,
    queries,
    servicesQuery,
  ]);

  const getItemsForQuery = useCallback(
    (tab: Exclude<FeedTab, "Para ti">): FeedItem[] => {
      const query = queries[tab];
      const allItems = query.data?.pages.flatMap((page) => page.items) || [];

      const uniqueItems = dedupeFeedItems(allItems);

      return uniqueItems;
    },
    [queries],
  );

  const getItemsForTab = useCallback(
    (tab: FeedTab): FeedItem[] => {
      if (tab === "Para ti") {
        const allItems = [
          ...getItemsForQuery("Publicaciones"),
          ...getItemsForQuery("Productos"),
          ...getItemsForQuery("Servicios"),
          ...getItemsForQuery("Negocios"),
        ];

        const tier = availableDiscoveryTier([
          publicationsQuery,
          productsQuery,
          servicesQuery,
          businessesQuery,
        ]);
        return groupFeedByLocation(
          allItems.filter(
            (item) => getFeedItemTier(item, { ciudad, departamento }) <= tier,
          ),
          { ciudad, departamento },
        ).flatMap((group) =>
          buildDiscoveryFeed(group, resolvedDiscoveryContext),
        );
      }

      return getItemsForQuery(tab);
    },
    [
      getItemsForQuery,
      resolvedDiscoveryContext,
      publicationsQuery,
      productsQuery,
      servicesQuery,
      businessesQuery,
      ciudad,
      departamento,
    ],
  );

  const sourceQueries = [
    publicationsQuery,
    productsQuery,
    servicesQuery,
    businessesQuery,
  ];
  const eligibleItems = getItemsForTab(activeTab);
  const initialReady =
    activeTab === "Para ti"
      ? isInitialCompositionReady(sourceQueries, eligibleItems.length > 0)
      : !queries[activeTab].isPending;
  const composition = useRef({ scope: historyScope, committed: false });
  if (composition.current.scope !== historyScope)
    composition.current = { scope: historyScope, committed: false };
  if (initialReady) composition.current.committed = true;
  const items = composition.current.committed ? eligibleItems : [];
  useFeedExposure(feedRoot, historyScope, items, addSeenId);
  const hasMore =
    activeTab === "Para ti"
      ? Boolean(
          publicationsQuery.hasNextPage ||
            productsQuery.hasNextPage ||
            servicesQuery.hasNextPage ||
            businessesQuery.hasNextPage,
        )
      : Boolean(queries[activeTab].hasNextPage);
  const isLoadingNext =
    activeTab === "Para ti"
      ? Boolean(
          publicationsQuery.isFetchingNextPage ||
            productsQuery.isFetchingNextPage ||
            servicesQuery.isFetchingNextPage ||
            businessesQuery.isFetchingNextPage,
        )
      : queries[activeTab].isFetchingNextPage;
  const isLoading = !params || !composition.current.committed;
  const failed = (
    activeTab === "Para ti" ? sourceQueries : [queries[activeTab]]
  ).filter((query) => query.isError);
  const socialState = publicationsQuery.isError
    ? "error"
    : publicationsQuery.isPending
      ? "loading"
      : items.some((item) => item.type === "publication")
        ? "available"
        : "empty";

  return (
    <div ref={feedRoot} className="p-0 w-full mx-auto ">
      <FeedRenderer
        items={items}
        isInitialLoading={isLoading}
        hasSourceError={failed.length > 0}
        socialState={socialState}
        traversalScope={historyScope}
        onRetry={() =>
          failed.forEach((query) => {
            void query.refetch();
          })
        }
        hasMore={hasMore}
        isLoadingNext={isLoadingNext}
        isFeedSettled={
          activeTab === "Para ti"
            ? sourceQueries.every(
                (query) =>
                  (query.isSuccess || query.isError) && !query.isFetching,
              )
            : (queries[activeTab].isSuccess || queries[activeTab].isError) &&
              !queries[activeTab].isFetching
        }
        sentinelRef={sentinelRef}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        discoveryContext={resolvedDiscoveryContext}
        categoriaSlug={categoriaSlug}
        categoriaNombre={categoriaNombre}
        categoriaIconName={categoriaIconName}
        ciudad={ciudad}
        departamento={departamento}
      />
    </div>
  );
}
