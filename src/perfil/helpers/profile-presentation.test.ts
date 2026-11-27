import {
  canonicalBusinessProfileUrl,
  profileContactHref,
  profileOfferLabel,
  publicExternalHref,
} from "./profile-presentation";

describe("public profile presentation", () => {
  it.each([
    "javascript:alert(1)",
    "data:text/html,x",
    "https://user:password@example.com",
    "myckeo-principal",
    "",
    "mailto:a@example.com",
  ])(
    "keeps an unsafe or incomplete external value non-actionable: %s",
    (value) => {
      expect(publicExternalHref(value)).toBeNull();
    },
  );
  it("keeps valid configured destinations without inventing a social handle", () => {
    expect(
      publicExternalHref("https://www.google.com/maps?q=5.54,-73.35"),
    ).toBe("https://www.google.com/maps?q=5.54,-73.35");
    expect(publicExternalHref("example.com/catalogo")).toBe(
      "https://example.com/catalogo",
    );
    expect(publicExternalHref("//example.com/catalogo")).toBe(
      "https://example.com/catalogo",
    );
  });
  it("shares the canonical profile, without current navigation parameters", () => {
    expect(
      canonicalBusinessProfileUrl("parrilla-internacional-tunja-tunja-r3jq"),
    ).toBe("https://myckeo.com/perfil/parrilla-internacional-tunja-tunja-r3jq");
    expect(
      canonicalBusinessProfileUrl(
        "perfil?tab=productos",
        "https://myckeo.com?utm_source=x",
      ),
    ).toBe("https://myckeo.com/perfil/perfil%3Ftab%3Dproductos");
  });
  it("offers contact only for a valid existing number", () => {
    expect(profileContactHref("+573182293083")).toBe(
      "https://wa.me/573182293083",
    );
    expect(profileContactHref("no configurado")).toBeNull();
    expect(profileContactHref()).toBeNull();
  });
  it("adapts offer entry to existing inventory", () => {
    expect(profileOfferLabel(true, 19, 3)).toEqual({
      tab: "Productos",
      label: "Ver menú",
    });
    expect(profileOfferLabel(false, 8, 0)).toEqual({
      tab: "Productos",
      label: "Ver productos",
    });
    expect(profileOfferLabel(false, 0, 3)).toEqual({
      tab: "Negocio",
      label: "Ver servicios",
    });
    expect(profileOfferLabel(false, 1, 3)).toEqual({
      tab: "Negocio",
      label: "Ver servicios",
    });
    expect(profileOfferLabel(false, 0, 0)).toBeNull();
  });
});
