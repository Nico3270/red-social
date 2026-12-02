"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa";
import { titulosPrincipales } from "@/config/fonts";
import ResenaProductoCard from "./ResenaProductoCard";
import type { ResenaProducto } from "../actions/getResenasProductoTestimonio";
import { getMejoresResenasProducto } from "../actions/getMejoresResenasProducto";
import { getPeoresResenasProducto } from "../actions/getPeoresResenasProducto";
import "swiper/css";
import "swiper/css/navigation";
import type { Swiper as SwiperType } from "swiper";

import {
  INITIAL_PRODUCT_REVIEW_FILTER,
  PRODUCT_REVIEW_LIMIT,
  type ProductReviewFilter,
} from "../productReviewFilter";

interface Props {
  resenas: ResenaProducto[];
  productSlug: string;
  initialError?: boolean;
}

const FeedResenasProducto: React.FC<Props> = ({
  resenas: initialResenas,
  productSlug,
  initialError = false,
}) => {
  const [resenas, setResenas] = useState(initialResenas);
  const [filter, setFilter] = useState<ProductReviewFilter>(
    INITIAL_PRODUCT_REVIEW_FILTER,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const requestId = useRef(0);
  const swiperRef = useRef<SwiperType | null>(null);
  useEffect(
    () => () => {
      requestId.current += 1;
    },
    [],
  );

  async function loadResenas(
    nextFilter: ProductReviewFilter = filter,
    retry = false,
  ) {
    // The selected filter already represents the exact server-rendered contract.
    if (nextFilter === filter && !retry) return;
    const id = ++requestId.current;
    setFilter(nextFilter);
    setLoading(true);
    setError(false);
    try {
      const result =
        nextFilter === "mejores"
          ? await getMejoresResenasProducto(productSlug, PRODUCT_REVIEW_LIMIT)
          : await getPeoresResenasProducto(productSlug, PRODUCT_REVIEW_LIMIT);
      if (id !== requestId.current) return;
      if (result.ok && result.resenas) setResenas(result.resenas);
      else setError(true);
    } catch {
      if (id === requestId.current) setError(true);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  return (
    <div data-reviews-filter={filter} aria-busy={loading} className="py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          className={`text-xl font-bold text-gray-800 ${titulosPrincipales.className}`}
        >
          Reseñas de este producto
        </h2>
        <div className="flex flex-wrap gap-2" aria-label="Orden de las reseñas">
          {(["mejores", "peores"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => void loadResenas(value)}
              aria-label={`Mostrar ${value} reseñas`}
              aria-pressed={filter === value}
              className={`min-h-11 rounded-full border px-4 py-2 text-sm font-semibold ${filter === value ? "border-[#b62b57] bg-[#fff0f5] text-[#9d2254]" : "border-slate-200 bg-white text-slate-600"}`}
            >
              {value === "mejores" ? "Mejores reseñas" : "Peores reseñas"}
            </button>
          ))}
        </div>
      </div>
      <p className="mb-3 text-sm text-slate-600">
        Hasta {PRODUCT_REVIEW_LIMIT} reseñas con calificación, de{" "}
        {filter === "mejores" ? "mayor a menor" : "menor a mayor"}.
      </p>
      {loading ? (
        <p role="status" className="py-2 text-sm text-slate-600">
          Cargando reseñas…
        </p>
      ) : error ? (
        <div role="status" className="text-sm text-slate-600">
          <p>No pudimos cargar las reseñas. Esto no indica que no existan.</p>
          <button
            type="button"
            className="min-h-11 font-semibold text-[#9d2254]"
            onClick={() => void loadResenas(filter, true)}
          >
            Reintentar reseñas
          </button>
        </div>
      ) : resenas.length === 0 ? (
        <p className="text-sm text-slate-600" data-reviews-empty>
          No hay reseñas con calificación para este filtro.
        </p>
      ) : (
        <>
          {/* Contenedor del carrusel con espacio para botones */}
          <div className="relative w-full lg:px-6">
            <Swiper
              modules={[Navigation, Pagination]}
              pagination={{ clickable: true }}
              spaceBetween={16}
              slidesPerView={1.2} // 👈 muestra un poquito del siguiente slide
              breakpoints={{
                640: { slidesPerView: 1.2, spaceBetween: 16 },
                768: { slidesPerView: 2, spaceBetween: 20 },
                1024: { slidesPerView: 3, spaceBetween: 24 },
              }}
              navigation={{
                prevEl: ".swiper-button-prev-custom",
                nextEl: ".swiper-button-next-custom",
              }}
              onSwiper={(swiper) => (swiperRef.current = swiper)}
              className="w-full"
            >
              {resenas.map((resena) => (
                <SwiperSlide
                  key={resena.id}
                  data-review-id={resena.id}
                  data-review-rating={resena.calificacion}
                >
                  <div className="w-full h-fit flex items-center justify-center">
                    <ResenaProductoCard
                      publicacion={{
                        id: resena.id,
                        usuario: resena.usuario,
                        negocio: resena.negocio,
                        tipo: "TESTIMONIO",
                        descripcion: resena.descripcion,
                        multimedia: resena.multimedia || [],
                        visibilidad: resena.visibilidad || "PUBLICA",
                        createdAt: resena.createdAt,
                        numLikes: resena.numLikes || 0,
                        numComentarios: resena.numComentarios || 0,
                        numCompartidos: resena.numCompartidos || 0,
                        userReaction: resena.userReaction || null,
                        comments: resena.comments || [],
                        calificacion: resena.calificacion,
                        isAuthenticated: !!resena.userReaction,
                      }}
                    />
                  </div>
                </SwiperSlide>
              ))}
            </Swiper>

            {/* Botones de navegación - Solo visibles en pantallas grandes */}
            {resenas.length > 1 && (
              <>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="swiper-button-prev-custom hidden lg:flex absolute top-1/2 -translate-y-1/2 -left-2 bg-white hover:bg-gray-50 rounded-full p-3 shadow-lg transition-all z-20 items-center justify-center"
                  aria-label="Reseñas anteriores"
                >
                  <FaArrowLeft className="text-gray-800 text-xl " />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="swiper-button-next-custom hidden lg:flex absolute top-1/2 -translate-y-1/2 -right-2 bg-white hover:bg-gray-50 rounded-full p-3 shadow-lg transition-all z-20 items-center justify-center"
                  aria-label="Siguientes reseñas"
                >
                  <FaArrowRight className="text-gray-800 text-xl" />
                </motion.button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
};
export default FeedResenasProducto;
