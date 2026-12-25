# AI Support Ticket System

Sistema de gestión de tickets de soporte construido con **Next.js 16 (App Router)**, **TypeScript estricto**, **Supabase (PostgreSQL + Auth + RLS)**, análisis inteligente con **Anthropic Claude** y automatización bidireccional mediante **webhooks n8n**.

Diseñado para funcionar en **modo dual**:
- **Modo Demo 24/7 (zero-config):** funciona de inmediato sin servicios externos activos, ideal para despliegues de portafolio y pruebas rápidas.
- **Modo Producción:** conecta Supabase, Anthropic Claude y n8n simplemente configurando las variables de entorno.

---

## Arquitectura

```mermaid
flowchart TD
  Client["Browser (Next.js App Router)"] --> MW["Edge Middleware (HMAC + RBAC)"]
  MW --> API["REST API Routes (/api/*)"]
  API --> Zod["Validación Zod + RBAC"]
  Zod --> Store["Persistencia (Supabase RLS / Demo Store)"]
  Zod --> AI["AI Analysis Service (Claude API -> Fallback heurístico)"]
  Zod --> N8NOut["n8n Outbound (HMAC-SHA256)"]
  N8NIn["n8n Inbound Webhook"] --> Verify["Timing-safe Secret + Zod"]
  Verify --> Store
```

---

## Qué demuestra este proyecto

- **Seguridad real**
  - Cookies de sesión firmadas con **HMAC-SHA256** (Web Crypto API, compatible con Edge y Node) y verificación de expiración.
  - Contraseñas hasheadas con **`scrypt`** y comparación en tiempo constante (`timingSafeEqual`).
  - **RBAC** centralizado (`lib/auth/rbac.ts`) aplicado tanto en navegación como en cada endpoint REST (`user`, `agent`, `admin`).
  - Protección contra **open redirects** (`lib/security/redirect.ts`), sanitización de usuarios (sin exponer credenciales) y **CSP** endurecida en producción.
- **Base de datos y RLS listos para producción**
  - Esquema completo en [supabase/migrations/20260101000000_init.sql](supabase/migrations/20260101000000_init.sql) con enums, índices, triggers y políticas **Row Level Security** por rol.
- **Resiliencia en integraciones**
  - Análisis con **Anthropic Claude** validado con Zod + timeout y **fallback heurístico transparente** (`isFallback: true`).
  - Webhooks **n8n bidireccionales** firmados con HMAC-SHA256 y despacho no bloqueante en escalados críticos y cambios de estado.
- **Calidad y testing**
  - Pruebas unitarias con **Vitest** cubriendo seguridad, RBAC, validaciones Zod y análisis IA.
  - Pipeline CI en GitHub Actions (`.github/workflows/ci.yml`): `typecheck` → `test` → `build`.

---

## Cuentas Demo (Modo 24/7)

| Rol | Email | Contraseña | Permisos |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@demo.com` | `admin123` | Gestión completa, panel `/dashboard/admin`, eliminar cualquier ticket |
| **Agent** | `agent@demo.com` | `agent123` | Ver y actualizar todos los tickets, comentar y escalar |
| **User** | `user@demo.com` | `user123` | Crear y ver solo sus propios tickets, comentar y cerrar/eliminar los suyos |

---

## Inicio rápido

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abre `http://localhost:3000`. En modo demo no necesitas credenciales externas; `/api/health` responde `200 OK` indicando `mode: "demo"`.

### Scripts de calidad

```bash
npm run typecheck   # Verificación estricta de TypeScript
npm test            # Tests unitarios con Vitest
npm run build       # Build de producción
npm run test:e2e    # Tests E2E con Playwright contra el build de producción
```

---

## Variables de entorno

Consulta [.env.example](.env.example):

- `DEMO_MODE`: `true` para forzar modo demo 24/7 (si no se define, se activa automáticamente cuando faltan credenciales de Supabase).
- `SESSION_SECRET`: clave secreta (mínimo 16 caracteres) para firmar cookies de sesión con HMAC-SHA256.
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`: conexión real a Supabase.
- `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`: habilita análisis real con Claude.
- `N8N_ESCALATION_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET`: habilita webhooks salientes y verificación timing-safe de webhooks entrantes.

---

## Estructura principal

```text
app/
  api/auth/*               # Login, register, logout, me (HMAC + scrypt + Zod)
  api/tickets/*            # CRUD completo con RBAC, búsqueda, paginación y escalado n8n
  api/n8n/webhook/         # Receptor entrante autenticado (timing-safe + Zod)
  api/health/              # Health check dual-mode (demo / production)
  dashboard/               # Dashboard operativo, tickets, detalle y panel admin
lib/
  auth/                    # Sesiones firmadas (Edge/Node) y helpers RBAC
  config/                  # Detección explícita de modo demo vs producción
  security/                # HMAC-SHA256, scrypt y validador anti open-redirect
  services/                # Cliente Claude con fallback y emisor n8n firmado
  validations/             # Esquemas Zod centralizados
supabase/
  migrations/              # Esquema PostgreSQL, índices, triggers y RLS
  seed.sql                 # Datos semilla de categorías
tests/                     # Tests unitarios (Vitest)
```
