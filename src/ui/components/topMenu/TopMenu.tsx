"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState, useRef, useId } from "react";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import { usePathname } from "next/navigation";
import { FaMapMarkerAlt, FaWhatsapp } from "react-icons/fa";
import { SideBar } from "../side-bar/SideBar";
import { DiscoveryCategories } from "../menu-section-bar/DiscoveryCategories";
import { useCartCatalogoStore } from "@/store/carro/carro-store";
import { useFavoritesCatalogoStore } from "@/store/favoritos/favoritos-store";
import { CrearModal } from "./Crear";
import { useSession } from "next-auth/react";
import { usePreferencesStore } from "@/store/preferences/preferences-store";
import { motion, AnimatePresence } from "framer-motion";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Typography,
} from "@mui/material";
import colombia from "@/config/colombia.json";
import { updateUserPreferences } from "@/preferences/actions/updateUserPreferences";
import { titleFont } from "@/config/fonts";
import SearchBar from "@/busqueda/componentes/SearchBar";

import { BusinessEntryLink } from "./BusinessEntryLink";
import styles from "./publicNavigation.module.css";

interface ColombiaDepartment {
  id: number;
  departamento: string;
  ciudades: string[];
}

const UpdateLocationModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  const { data: session } = useSession();
  const { ciudad, departamento, preferencias, setUbicacion, setGeo } =
    usePreferencesStore(); // ← setGeo agregado
  const dialogRoot = useRef<HTMLDivElement>(null);
  const dialogTitle = useId();
  const departmentLabel = useId();
  const cityLabel = useId();
  useDialogFocus(isOpen, dialogRoot, onClose);
  useEffect(() => {
    if (isOpen) {
      setSelectedDepartamento(departamento);
      setSelectedCity(ciudad);
      setShowThankYou(false);
      setAlert(null);
    }
  }, [isOpen, ciudad, departamento]);
  const [selectedDepartamento, setSelectedDepartamento] =
    useState(departamento);
  const [selectedCity, setSelectedCity] = useState(ciudad);
  const [cities, setCities] = useState<string[]>([]);
  const [alert, setAlert] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showThankYou, setShowThankYou] = useState(false);

  useEffect(() => {
    if (selectedDepartamento) {
      const deptData = (colombia as ColombiaDepartment[]).find(
        (dept) => dept.departamento === selectedDepartamento,
      );
      setCities(deptData ? deptData.ciudades : []);
    } else {
      setCities([]);
    }
  }, [selectedDepartamento]);

  const handleSave = async () => {
    if (!selectedCity || !selectedDepartamento) {
      setAlert({
        type: "error",
        message: "Completa todos los campos requeridos.",
      });
      return;
    }

    setIsSaving(true);
    setAlert(null);

    // Actualizar store
    setUbicacion(selectedCity, selectedDepartamento);
    setGeo(null, null); // ← Limpia GPS para forzar feed por ciudad (viaje)

    // Si autenticado, guardar en DB
    if (session?.user) {
      const response = await updateUserPreferences({
        ciudad: selectedCity,
        departamento: selectedDepartamento,
        preferencias,
      });
      if (!response.ok) {
        setAlert({ type: "error", message: response.message });
        setIsSaving(false);
        return;
      }
    }

    setIsSaving(false);
    setShowThankYou(true);
    setTimeout(onClose, 3000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={dialogRoot}
          role="dialog"
          aria-modal="true"
          aria-labelledby={dialogTitle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{
              type: "spring",
              damping: 25,
              stiffness: 400,
              duration: 0.3,
            }}
            className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden p-6 md:p-8 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              aria-label="Cerrar ubicación"
              onClick={onClose}
              className="min-h-11 min-w-11 absolute top-4 right-4 text-gray-500 hover:text-gray-700 transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>

            <AnimatePresence mode="wait">
              {showThankYou ? (
                <motion.div
                  key="thankyou"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3 }}
                  className="text-center space-y-4"
                >
                  <Typography
                    id={dialogTitle}
                    variant="h5"
                    sx={{ fontWeight: "medium", color: "text.primary" }}
                  >
                    ¡Gracias!
                  </Typography>
                  <Typography
                    variant="body1"
                    sx={{ color: "text.secondary", lineHeight: 1.6 }}
                  >
                    Tu ubicación ha sido actualizada. ¡Disfruta explorando la
                    plataforma!
                  </Typography>
                </motion.div>
              ) : (
                <motion.div
                  key="form"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  <Typography
                    id={dialogTitle}
                    variant="h6"
                    sx={{
                      fontWeight: "medium",
                      mb: 2,
                      textAlign: "center",
                      color: "text.primary",
                    }}
                  >
                    Actualizar Ubicación
                  </Typography>

                  {alert && (
                    <Alert
                      severity={alert.type}
                      sx={{ mb: 2, borderRadius: "12px" }}
                    >
                      {alert.message}
                    </Alert>
                  )}

                  <FormControl fullWidth variant="outlined" sx={{ mb: 2 }}>
                    <InputLabel id={departmentLabel} shrink>
                      Departamento
                    </InputLabel>
                    <Select
                      labelId={departmentLabel}
                      value={selectedDepartamento}
                      onChange={(e) => {
                        setSelectedDepartamento(e.target.value as string);
                        setSelectedCity("");
                      }}
                      label="Departamento"
                      sx={{ borderRadius: "12px" }}
                    >
                      <MenuItem value="">Selecciona</MenuItem>
                      {(colombia as ColombiaDepartment[]).map((dept) => (
                        <MenuItem key={dept.id} value={dept.departamento}>
                          {dept.departamento}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl
                    fullWidth
                    variant="outlined"
                    disabled={!selectedDepartamento}
                    sx={{ mb: 2 }}
                  >
                    <InputLabel id={cityLabel} shrink>
                      Ciudad
                    </InputLabel>
                    <Select
                      labelId={cityLabel}
                      value={selectedCity}
                      onChange={(e) =>
                        setSelectedCity(e.target.value as string)
                      }
                      label="Ciudad"
                      sx={{ borderRadius: "12px" }}
                    >
                      <MenuItem value="">Selecciona</MenuItem>
                      {cities.map((city, idx) => (
                        <MenuItem key={idx} value={city}>
                          {city}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <Button
                    variant="contained"
                    fullWidth
                    onClick={handleSave}
                    disabled={isSaving}
                    sx={{
                      mt: 4,
                      borderRadius: "12px",
                      py: 1.5,
                      bgcolor: "primary.main",
                      textTransform: "none",
                      fontWeight: "medium",
                    }}
                  >
                    {isSaving ? (
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <CircularProgress
                          size={24}
                          color="inherit"
                          sx={{ mr: 1 }}
                        />
                        Actualizando...
                      </Box>
                    ) : (
                      "Actualizar Ubicación"
                    )}
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const TopMenu = () => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCrearModalOpen, setIsCrearModalOpen] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const pathname = usePathname();
  const totalItemsInCart = useCartCatalogoStore((state) =>
    state.getTotalItems(),
  );
  const totalFavorites = useFavoritesCatalogoStore((state) =>
    state.getTotalItems(),
  );
  const { data: session } = useSession();
  const isNegocio = session?.user?.role === "negocio";
  const { ciudad, userLat, userLong } = usePreferencesStore();
  const isDiscoveryPage =
    pathname === "/" || pathname?.startsWith("/category/");

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Mostrar ícono GPS si hay coordenadas
  const showGpsIcon = userLat != null && userLong != null;

  const handleAyudaClick = () => {
    window.open(
      "https://wa.me/573132492256?text=Hola,%20necesito%20ayuda",
      "_blank",
    );
  };

  return (
    <>
      <header
        className={`${styles.prototypeHeader} top-0 w-full border-b bg-white shadow-sm sticky z-40`}
      >
        <div className={styles.prototypeMain}>
          <div
            className={`${styles.desktopRow} ${isDiscoveryPage ? styles.discovery : ""}`}
          >
            {/* Logo a la izquierda */}
            <Link href="/" className={styles.brand}>
              <Image
                src="/imgs/Logo Final (1).png"
                alt="Logo Myckeo"
                width={44}
                height={44}
                className="rounded-full"
                priority
              />
              <span
                className={`text-2xl font-bold text-gray-900 tracking-tight relative ${titleFont.className}`}
                style={{ textShadow: "1px 1px 2px rgba(0,0,0,0.15)" }}
              >
                Myckeo
              </span>
            </Link>

            {/* Barra de búsqueda centrada con botón de ubicación al lado */}
            <div className={styles.searchArea}>
              <div className={styles.searchSlot}>
                <SearchBar compact />
              </div>
              <button
                onClick={() => setIsLocationModalOpen(true)}
                className={styles.location}
                aria-label={`Cambiar ubicación: ${ciudad || "Seleccionar ciudad"}${showGpsIcon ? " (GPS)" : ""}`}
                title={ciudad || "Seleccionar ciudad"}
              >
                <FaMapMarkerAlt
                  className={`mr-2 ${showGpsIcon ? "text-green-600" : "text-gray-500"}`}
                />
                <span className={styles.city}>
                  {ciudad || "Seleccionar Ciudad"}
                </span>
                {showGpsIcon && (
                  <span className="ml-1 text-xs text-green-600">GPS</span>
                )}
              </button>
            </div>

            {/* Iconos de navegación alineados a la derecha */}
            <nav
              className={styles.desktopActions}
              aria-label="Navegación principal"
            >
              {/* Inicio */}
              <Link
                href="/"
                className="
              group relative flex flex-col items-center justify-center 
              w-12 h-12 md:w-14 md:h-14 
              rounded-xl border border-gray-200 
              bg-white shadow-md 
              hover:shadow-lg hover:border-blue-200
              transition-all duration-300
            "
              >
                <Image
                  src="/imgs/iconos/home.png"
                  alt="Inicio"
                  width={24}
                  height={24}
                  unoptimized
                  className="
                w-5 h-5 md:w-6 md:h-6 text-gray-600 
                transform transition-all duration-300-  cvbnm,.--  0-.,  NM.-   
                group-hover:scale-110 group-hover:-translate-y-0.5 
                group-hover:rotate-3
              "
                />
                <span className="text-[10px] md:text-[11px] font-medium mt-1 text-gray-500 group-hover:text-blue-600">
                  Inicio
                </span>
              </Link>

              {/* Carrito */}
              <Link
                href={mounted && totalItemsInCart > 0 ? "/carro" : "/empty"}
                className="
              group relative flex flex-col items-center justify-center 
              w-12 h-12 md:w-14 md:h-14 
              rounded-xl border border-gray-200 
              bg-white shadow-md 
              hover:shadow-lg hover:border-blue-200
              transition-all duration-300
            "
              >
                <Image
                  src="/imgs/iconos/cart.png"
                  alt="Carrito"
                  width={24}
                  height={24}
                  unoptimized
                  className="
                w-5 h-5 md:w-6 md:h-6 text-gray-600 
                transform transition-all duration-300 
                group-hover:scale-110 group-hover:-translate-y-0.5 
                group-hover:rotate-3
              "
                />
                {mounted && totalItemsInCart > 0 && (
                  <span className="absolute -top-1 -right-1 bg-emerald-600 text-white font-bold rounded-full text-[10px] min-w-[18px] h-[18px] flex items-center justify-center shadow-md">
                    {totalItemsInCart}
                  </span>
                )}
                <span className="text-[10px] md:text-[11px] font-medium mt-1 text-gray-500 group-hover:text-emerald-600">
                  Carro
                </span>
              </Link>

              {/* Favoritos */}
              <Link
                href="/favoritos"
                className="
              group relative flex flex-col items-center justify-center 
              w-12 h-12 md:w-14 md:h-14 
              rounded-xl border border-gray-200 
              bg-white shadow-md 
              hover:shadow-lg hover:border-blue-200
              transition-all duration-300
            "
              >
                <Image
                  src="/imgs/iconos/heart.png"
                  alt="Favoritos"
                  width={24}
                  height={24}
                  unoptimized
                  className="
                w-5 h-5 md:w-6 md:h-6 text-gray-600 
                transform transition-all duration-300 
                group-hover:scale-110 group-hover:-translate-y-0.5 
                group-hover:rotate-3
              "
                />
                {mounted && totalFavorites > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white font-bold rounded-full text-[10px] min-w-[18px] h-[18px] flex items-center justify-center shadow-md">
                    {totalFavorites}
                  </span>
                )}
                <span className="text-[10px] md:text-[11px] font-medium mt-1 text-gray-500 group-hover:text-red-500">
                  Favoritos
                </span>
              </Link>

              {isNegocio && (
                <button
                  aria-haspopup="dialog"
                  aria-label="Crear"
                  onClick={() => setIsCrearModalOpen(true)}
                  className="
                group relative flex flex-col items-center justify-center 
                w-12 h-12 md:w-14 md:h-14 
                rounded-xl border border-gray-200 
                bg-white shadow-md 
                hover:shadow-lg hover:border-blue-200
                transition-all duration-300
              "
                >
                  <Image
                    src="/imgs/iconos/plus.png"
                    alt="Crear"
                    width={24}
                    height={24}
                    unoptimized
                    className="
                  w-5 h-5 md:w-6 md:h-6 text-gray-600 
                  transform transition-all duration-300 
                  group-hover:scale-110 group-hover:-translate-y-0.5 
                  group-hover:rotate-3
                "
                  />
                  <span className="text-[10px] md:text-[11px] font-medium mt-1 text-gray-500 group-hover:text-purple-600">
                    Crear
                  </span>
                </button>
              )}

              {/* Perfil */}
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="
              group relative flex flex-col items-center justify-center 
              w-12 h-12 md:w-14 md:h-14 
              rounded-xl border border-gray-200 
              bg-white shadow-md 
              hover:shadow-lg hover:border-blue-200
              transition-all duration-300
            "
              >
                <Image
                  src="/imgs/iconos/profile.png"
                  alt="Perfil"
                  width={24}
                  height={24}
                  unoptimized
                  className="
                w-5 h-5 md:w-6 md:h-6 text-gray-600 
                transform transition-all duration-300 
                group-hover:scale-110 group-hover:-translate-y-0.5 
                group-hover:rotate-3
              "
                />
                <span className="text-[10px] md:text-[11px] font-medium mt-1 text-gray-500 group-hover:text-indigo-600">
                  Perfil
                </span>
              </button>

              {/* Ayuda (WhatsApp) */}
              <button
                onClick={handleAyudaClick}
                className="
              group relative flex flex-col items-center justify-center 
              w-12 h-12 md:w-14 md:h-14 
              rounded-xl border border-gray-200 
              bg-white shadow-md 
              hover:shadow-lg hover:border-blue-200
              transition-all duration-300
            "
              >
                <FaWhatsapp
                  className="
                w-5 h-5 md:w-6 md:h-6 text-green-600 
                transform transition-all duration-300 
                group-hover:scale-110 group-hover:-translate-y-0.5 
                group-hover:rotate-3
              "
                />
                <span className="text-[10px] md:text-[11px] font-medium mt-1 text-gray-500 group-hover:text-green-600">
                  ayuda
                </span>
              </button>
            </nav>
          </div>

          <BusinessEntryLink />
        </div>

        {/* Drawer lateral */}
        <SideBar open={isDrawerOpen} toggleDrawer={setIsDrawerOpen} />
        <DiscoveryCategories compact />
        <CrearModal
          isOpen={isCrearModalOpen}
          onClose={() => setIsCrearModalOpen(false)}
        />
        <UpdateLocationModal
          isOpen={isLocationModalOpen}
          onClose={() => setIsLocationModalOpen(false)}
        />
      </header>
    </>
  );
};
