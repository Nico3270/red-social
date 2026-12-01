"use client";

import { FaHeart } from "react-icons/fa";
import { useFavoritesCatalogoStore } from "@/store/favoritos/favoritos-store";

interface AddFavoritesProps {
  id: string;
  title: string;
  price: number;
  description: string;
  slug: string;
  images: string[];
  descripcionCorta: string;
  sections: string[];
  slugNegocio: string;
  accessibleLabel?: string;
}

export const AddFavorites: React.FC<AddFavoritesProps> = ({
  id,
  title,
  price,
  description,
  slug,
  images,
  descripcionCorta,
  sections,
  slugNegocio,
  accessibleLabel,
}) => {
  const { favorites, addProductFavorites, removeProductFavorites } =
    useFavoritesCatalogoStore();

  const isFavorite = favorites.some((item) => item.id === id);

  const handleToggleFavorite = () => {
    const favoriteProduct = {
      id,
      slug,
      nombre: title,
      precio: price,
      descripcion: description,
      descripcionCorta,
      images,
      sections,
      slugNegocio,
    };

    if (isFavorite) {
      removeProductFavorites(id);
    } else {
      addProductFavorites(favoriteProduct);
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label={accessibleLabel || `Guardar ${title} en favoritos`}
        aria-pressed={isFavorite}
        onClick={handleToggleFavorite}
        className={`min-h-11 min-w-11 p-2 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a52652] transition-colors duration-300 ease-in-out shadow-sm z-20
    ${
      isFavorite
        ? "bg-red-100 text-red-500 hover:bg-red-200"
        : "bg-white text-gray-500 hover:bg-gray-100"
    }`}
      >
        <FaHeart
          aria-hidden="true"
          className={`text-xl ${isFavorite ? "text-red-500" : "text-gray-400"}`}
        />
      </button>
    </>
  );
};
