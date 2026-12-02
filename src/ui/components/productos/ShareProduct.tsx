"use client";

import { useEffect, useRef, useState } from "react";
import { FaShareAlt } from "react-icons/fa";
import styles from "./productDetail.module.css";
import { InfoEmpresa } from "@/config/config";

export function ShareProduct({ slug, title }: { slug: string; title: string }) {
  const url = `${InfoEmpresa.linkWebProduccion.replace(/\/$/, "")}/producto/${encodeURIComponent(slug)}`;
  const [message, setMessage] = useState("");
  const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState(false);
  const linkRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeLink = () => {
    setManual(false);
    setMessage("");
    triggerRef.current?.focus();
  };
  useEffect(() => {
    if (manual) {
      linkRef.current?.focus();
      linkRef.current?.select();
    }
  }, [manual]);

  async function share() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      if (navigator.share) {
        try {
          await navigator.share({ title, url });
          return;
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") return;
        }
      }
      if (navigator.clipboard?.writeText && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(url);
          setMessage("Enlace copiado");
          return;
        } catch {
          /* Clipboard can be denied by the browser; keep the URL accessible. */
        }
      }
      setManual(true);
      setMessage("Selecciona y copia el enlace del producto");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.share}>
      <button
        type="button"
        ref={triggerRef}
        className={styles.quietAction}
        onClick={() => void share()}
        disabled={busy}
        aria-label="Compartir producto"
      >
        <FaShareAlt aria-hidden="true" /> <span>Compartir</span>
      </button>
      <span role="status" className={styles.shareStatus}>
        {message}
      </span>
      {manual && (
        <div className={styles.copyLink}>
          <input
            ref={linkRef}
            aria-label="Enlace del producto para copiar"
            readOnly
            value={url}
            onFocus={(event) => event.currentTarget.select()}
            onKeyDown={(event) => {
              if (event.key === "Escape") closeLink();
            }}
          />
          <button type="button" onClick={closeLink}>
            Cerrar enlace
          </button>
        </div>
      )}
    </div>
  );
}
