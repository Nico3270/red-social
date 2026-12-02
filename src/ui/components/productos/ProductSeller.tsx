"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { FollowButton } from "@/feed/componentes/FollowButton";
import type { ProductRedSocial } from "@/interfaces/productRedSocial.interface";
import { getCloudinaryImageUrl } from "@/lib/cloudinary/buildCloudinaryDeliveryUrl";
import {
  PLACEHOLDER_BUSINESS_IMAGE,
  resolveSafeImageSource,
} from "@/lib/media/resolveSafeImageSource";
import styles from "./productDetail.module.css";

export function ProductSeller({
  product,
  location,
}: {
  product: ProductRedSocial;
  location?: string;
}) {
  const { data: session } = useSession();
  const [failed, setFailed] = useState(false);
  if (!product.slugNegocio) return null;
  return (
    <div className={styles.seller}>
      <Link
        href={`/perfil/${product.slugNegocio}`}
        className={styles.sellerIdentity}
        aria-label={`Ver negocio ${product.nombreNegocio}`}
      >
        <Image
          src={
            failed
              ? PLACEHOLDER_BUSINESS_IMAGE
              : getCloudinaryImageUrl(
                  resolveSafeImageSource(
                    product.negocioFotoPerfil,
                    PLACEHOLDER_BUSINESS_IMAGE,
                  ),
                  "avatar",
                )
          }
          alt=""
          width={44}
          height={44}
          onError={() => setFailed(true)}
        />
        <span>
          <small>Vendido por</small>
          <strong>{product.nombreNegocio || "Ver negocio"}</strong>
          {location && <small>{location}</small>}
        </span>
      </Link>
      {session?.user?.negocioId !== product.negocioId && (
        <FollowButton
          followedId={product.negocioId}
          type="USER_TO_BUSINESS"
          className={styles.follow}
        />
      )}
    </div>
  );
}
