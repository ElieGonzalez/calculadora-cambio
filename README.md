# Calculadora ARS · USDT · Bolívares

Aplicación web mobile-first (e instalable como PWA en el celular) para calcular conversiones entre pesos argentinos (**ARS**), **USDT** y bolívares venezolanos (**Bs.**) con cotizaciones manuales editables.

- **Producción:** https://calcucambio.vercel.app
- **Staging:** https://calcucambio-stag.vercel.app
- **QA:** https://calcucambio-qa.vercel.app
- **Guía de uso y pruebas:** [GUIA_USO.md](./GUIA_USO.md)
- **Especificación y hoja de ruta:** [PRODUCT_SPEC.md](./PRODUCT_SPEC.md)

## Desarrollo local

```bash
npm install
npm run dev
```

Comandos de verificación:

```bash
npm run typecheck  # Validación de tipos TypeScript
npm run lint       # ESLint
npm test           # Tests unitarios del motor de cálculo
npm run build      # Build de producción Next.js
```

## Flujo de ramas y CI/CD con GitHub Actions + Vercel

El repositorio usa 3 ambientes gestionados por GitHub Actions en [`.github/workflows/ci-cd.yml`](./.github/workflows/ci-cd.yml):

| Rama | Ambiente | Qué hace el pipeline |
| --- | --- | --- |
| `feat/*` → PR a `qa` | `preview` | Corre CI (`typecheck`, `lint`, `test`, `build`), despliega Preview único en Vercel y comenta la URL en el PR |
| `qa` | `qa` | Corre CI, actualiza https://calcucambio-qa.vercel.app y **crea/actualiza el PR `qa → staging`** (merge manual) |
| `staging` | `staging` | Corre CI, actualiza https://calcucambio-stag.vercel.app y **crea/actualiza el PR `staging → main`** (merge manual) |
| `main` | `production` | Corre CI y, solo si todo pasa, actualiza https://calcucambio.vercel.app |

### Secrets requeridos en GitHub

En tu repositorio de GitHub ir a **Settings → Secrets and variables → Actions → New repository secret** y cargar:

1. `VERCEL_TOKEN`: token personal generado en Vercel (**Account Settings → Tokens**).
2. `VERCEL_ORG_ID`: ID de tu equipo/cuenta de Vercel (desde `.vercel/project.json`).
3. `VERCEL_PROJECT_ID`: ID del proyecto en Vercel (desde `.vercel/project.json`).

> **Importante:** Como el deploy lo ejecuta GitHub Actions (`vercel deploy --prebuilt`), **no conectes el auto-deploy de Git en Vercel** para este proyecto (o desactivá el deploy automático desde `vercel.json`), así evitás que cada push dispare dos despliegues duplicados.
