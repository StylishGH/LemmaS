import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/landing", "/portfolio", "/sobre/proxima-questao", "/questoes", "/lemas", "/opinioes", "/privacidade", "/termos", "/regras"],
        disallow: ["/api/", "/admin/", "/auditoria-figuras", "/auth/"],
      },
    ],
    sitemap: "https://lemmas.com.br/sitemap.xml",
  };
}
