"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa";
import { titulosPrincipales } from "@/config/fonts";
import ResenaProductoCard from "./ResenaProductoCard";
import { ResenaProducto } from "../actions/getResenasProductoTestimonio";
import { getMejoresResenasProducto } from "../actions/getMejoresResenasProducto";
import { getPeoresResenasProducto } from "../actions/getPeoresResenasProducto";
import "swiper/css";
import "swiper/css/navigation";
import type { Swiper as SwiperType } from "swiper";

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
  const [resenas, setResenas] = useState<ResenaProducto[]>(initialResenas);
  const [filter, setFilter] = useState<"mejores" | "peores">("mejores");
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

  async function loadResenas(nextFilter = filter) {
    const id = ++requestId.current;
    setFilter(nextFilter);
    setLoading(true);
    setError(false);
    try {
      const result =
        nextFilter === "mejores"
          ? await getMejoresResenasProducto(productSlug)
          : await getPeoresResenasProducto(productSlug);
      if (id !== requestId.current) return;
      if (result.ok && result.resenas) setResenas(result.resenas);
      else setError(true);
    } catch {
      if (id === requestId.current) setError(true);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  if (error)
    return (
      <div className="py-2 text-sm text-slate-600" role="status">
        <h2 className="text-lg font-semibold text-slate-800">
          Reseñas de este producto
        </h2>
        <p>No pudimos cargar las reseñas. Esto no indica que no existan.</p>
        <button
          className="min-h-11 font-semibold text-[#9d2254]"
          onClick={() => void loadResenas()}
        >
          Reintentar reseñas
        </button>
      </div>
    );

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="max-w-screen-xl mx-auto px-4 sm:px-0 py-4 sm:py-6 text-center text-gray-500"
      >
        Cargando reseñas...
      </motion.div>
    );
  }

  if (!resenas || resenas.length === 0) {
    return (
      <div className="py-2 text-sm text-slate-600">
        <h2
          className={`text-lg font-semibold text-slate-800 ${titulosPrincipales.className}`}
        >
          Reseñas de este producto
        </h2>
        <p className="mt-1">
          Este producto aún no tiene reseñas. ¿Lo conoces? Comparte tu
          experiencia.
        </p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="max-w-screen-xl mx-auto px-4 sm:px-0 py-4 sm:py-2"
    >
      {/* Botones de filtro */}
      <div className="flex flex-col sm:flex-row justify-center items-center mb-0 gap-4">
        <h2
          className={`text-2xl sm:text-3xl font-bold text-gray-800 ${titulosPrincipales.className}`}
        >
          Reseñas de este producto
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => void loadResenas("mejores")}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 shadow-sm ${
              filter === "mejores"
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
            aria-label="Mostrar mejores reseñas"
          >
            Mejores Reseñas
          </button>
          <button
            onClick={() => void loadResenas("peores")}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 shadow-sm ${
              filter === "peores"
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
            aria-label="Mostrar peores reseñas"
          >
            Peores Reseñas
          </button>
        </div>
      </div>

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
            <SwiperSlide key={resena.id}>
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
    </motion.div>
  );
};

export default FeedResenasProducto;
