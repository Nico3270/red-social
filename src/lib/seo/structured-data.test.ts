import { businessStructuredData, serializeJsonLd } from "./structured-data";
import type { InformacionInicialNegocio } from "@/actions/perfil/getInfoPerfilSlugNegocio";

const business = {
  visibility: "PUBLISHED",
  nombreNegocio: "Negocio fixture",
  descripcionNegocio: "Descripción fixture",
  ciudadNegocio: "Tunja",
  departamentoNegocio: "Boyacá",
  telefonoNegocio: "+573001112233",
  imagenPortada: "https://images.example/cover.png",
  facebook: "https://facebook.example/business",
  instagram: "usuario-sin-url",
} as InformacionInicialNegocio;

describe("crawlable and safe JSON-LD", () => {
  it("emits a LocalBusiness object only for the existing PUBLISHED visibility", () => {
    expect(
      businessStructuredData(business, "https://myckeo.com/perfil/fixture"),
    ).toEqual(
      expect.objectContaining({
        "@type": "LocalBusiness",
        url: "https://myckeo.com/perfil/fixture",
        name: business.nombreNegocio,
        sameAs: [business.facebook],
      }),
    );
  });
  it.each(["UNLISTED", "HIDDEN"] as const)(
    "does not describe %s businesses",
    (visibility) => {
      expect(
        businessStructuredData(
          { ...business, visibility },
          "https://myckeo.com/perfil/fixture",
        ),
      ).toBeNull();
    },
  );
  it("preserves values without allowing script termination or executable HTML", () => {
    const input = {
      name: "</script><script>globalThis.injected=true</script>",
      description: 'Comida < fresca & "local" >',
    };
    const json = serializeJsonLd(input);
    expect(json).not.toContain("<");
    expect(json).toContain("\\u003c/script>");
    expect(JSON.parse(json)).toEqual(input);
  });
  it("does not fabricate social destinations and excludes executable protocols", () => {
    expect(
      businessStructuredData(
        { ...business, facebook: "javascript:alert(1)" },
        "https://myckeo.com/perfil/fixture",
      )?.sameAs,
    ).toEqual([]);
  });
});
