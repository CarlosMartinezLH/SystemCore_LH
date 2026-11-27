# 🚀 LanAhora SystemCore 2.0 — Ecosistema Tecnológico & Operativo
**LanAhora (SOFOM E.N.R.)**  
*Plataforma Central de Crédito, Distribuidoras (DVs), LanaTienda a 16 Quincenas, Biometría Facial, Apps Móviles Flutter y Dispersión SPEI*

---

## 📚 Mapa de Documentación Oficial

| Documento | Enlace | Audiencia | Contenido Principal |
| :--- | :---: | :---: | :--- |
| **💻 Guía Windows** | [`GUIA_INSTALACION_WINDOWS.md`](GUIA_INSTALACION_WINDOWS.md) | Desarrolladores (Windows) | **¡Empieza aquí en Windows!** Clonado, `.env.local`, PostgreSQL 16 / Prisma, Docker/Keycloak y Flutter. |
| **🐧 Guía Linux** | [`GUIA_NUEVO_EQUIPO.md`](GUIA_NUEVO_EQUIPO.md) | Desarrolladores (Linux) | Instalación rápida en Linux Mint / Ubuntu con `setup_linux.sh`. |
| **📘 README Técnico** | [`README_TECNICO.md`](README_TECNICO.md) | Desarrolladores / DevOps | Arquitectura Next.js 16 + Prisma + PostgreSQL 16, Flutter, Keycloak OIDC, APIs REST y despliegue. |
| **📗 README Público** | [`README_PUBLICO.md`](README_PUBLICO.md) | Operación / DVs | Guía funcional de módulos, LanaTienda a 16 quincenas fijas, canje digital y FAQ. |
| **🛡️ Ciberseguridad** | [`PRUEBAS_CIBERSEGURIDAD.md`](PRUEBAS_CIBERSEGURIDAD.md) | Seguridad / Auditores | Bitácora de hardening OWASP, JWT HMAC-SHA256, RBAC, webhooks firmados, SAT 69-B y Zero Trust. |
| **📊 Presentación** | [`PRESENTACION_EJECUTIVA.md`](PRESENTACION_EJECUTIVA.md) | Dirección General | Resumen ejecutivo sobre digitalización, arquitectura objetivo e impacto operativo. |

---

## 1. Ficha Técnica de la Plataforma

| Parámetro | Especificación |
| :--- | :--- |
| **Framework Web Core** | **Next.js 16.4.5** (App Router, Turbopack, React 19.3.0, TypeScript 5.x) |
| **Base de Datos & ORM** | **PostgreSQL 16** + **Prisma ORM 6.6** (`prisma/schema.prisma`, `seed.ts`, `etl_from_sqlserver.ts`) |
| **Estilos & UI System** | Tailwind CSS v4, Lucide Icons, Canvas Signature API, SheetJS (`xlsx` solo exportación cliente) |
| **Servidor de Identidad (IAM)** | **Keycloak 26.8.2** (OpenID Connect, Realm `lanahora`, Client `systemcore-web`, PKCE) |
| **Autenticación & RBAC** | `src/lib/auth/serverAuth.ts` — JWT **HMAC-SHA256** (`timingSafeEqual`), OTP para operaciones críticas y alcance por sucursal |
| **Perímetro & Multi-Dominio** | `src/proxy.ts` (Next.js 16 Proxy, Cloudflare Zero Trust, HSTS/CSP headers, soporte `tienda.lanahora.com`) |
| **Apps Móviles (Monorepo)** | **Flutter 3.x / Dart 3.5+**: [`apps/lanapp_distribuidora`](apps/lanapp_distribuidora) (iOS & Android) y [`apps/mi_oficina_virtual`](apps/mi_oficina_virtual) (Ballast 2026 endurecida) |
| **Seguridad Móvil & Webhooks** | `flutter_secure_storage`, TLS estricto en release (sin bypass), Webhooks con firma **HMAC-SHA256** |
| **Sincronización Multi-Sistema** | Persistencia PostgreSQL + Bus Reactivo (`/api/sync`) + Web Push VAPID + ADB Reverse Port 3000 |
| **Estrategia Git** | Rama principal de desarrollo: `develop` |

---

## 2. Arquitectura General

```mermaid
flowchart TD
    subgraph Clientes ["Capa de Aplicaciones & Portales"]
        WEB["SystemCore Web (Next.js 16 / React 19)"]
        TIENDA["LanaTienda Web (/tienda · tienda.lanahora.com)"]
        APP_LAN["LanApp Distribuidoras (apps/lanapp_distribuidora)"]
        APP_OFI["Mi Oficina Virtual (apps/mi_oficina_virtual)"]
    end

    subgraph CoreAPI ["API Gateway & Capa de Negocio (Next.js App Router)"]
        PROXY["Perímetro Zero Trust & Headers (src/proxy.ts)"]
        AUTH["Auth HMAC-SHA256 / Keycloak OIDC / OTP"]
        SYNC["Sync Bus (/api/sync) & APIs Móviles (/api/mobile/*)"]
        FIN["Cartera, Cobranza, Quitas, Dispersión STP & Financial API"]
        TIENDA_API["LanaTienda & Proveedores Dropshipping (Webhook HMAC)"]
        KYC["Motor KYC: RENAPO, INE OCR, Biometría & SAT 69-B"]
    end

    subgraph Persistencia ["Persistencia & Identidad"]
        PG["PostgreSQL 16 (lanahora_core via Prisma ORM)"]
        KC["Keycloak 26.8.2 IAM (Docker 127.0.0.1:8080)"]
        ETL["ETL Migración desde SQL Server legado (prisma/etl_from_sqlserver.ts)"]
    end

    WEB & TIENDA & APP_LAN & APP_OFI --> PROXY --> AUTH
    AUTH --> SYNC & FIN & TIENDA_API & KYC
    SYNC & FIN & TIENDA_API --> PG
    AUTH <--> KC
    ETL -.-> PG
```

---

## 3. Inicio Rápido & Ejecución Local

> [!TIP]
> **¿Trabajas en Windows?** Consulta la guía detallada paso a paso en **[`GUIA_INSTALACION_WINDOWS.md`](GUIA_INSTALACION_WINDOWS.md)**.

### 3.1. Requisitos Previos
* **Node.js** >= 20.x LTS y **npm** >= 9.x
* **PostgreSQL 16** (vía Docker `docker compose up -d` o instalación local en `127.0.0.1:5432`)
* **Keycloak 26.x** *(opcional en desarrollo; incluido en `docker-compose.yml`)*
* **Flutter 3.24+ / Dart 3.5+** *(solo si compilas las apps en `apps/`)*

### 3.2. Instalación y Arranque
```bash
# 1. Clonar y posicionarse en la rama develop
git clone https://github.com/CarlosMartinezLH/SystemCore_LH.git
cd SystemCore_LH
git checkout develop

# 2. Crear variables de entorno locales desde la plantilla segura
cp .env.example .env.local
# (En Windows CMD/PowerShell: copy .env.example .env.local)

# 3. Instalar dependencias y preparar Prisma + PostgreSQL 16
npm install
docker compose up -d          # Levanta PostgreSQL 16 (core-db) y Keycloak 26.8.2
npm run db:generate
npm run db:push
npm run db:seed               # Opcional: poblar datos iniciales de desarrollo

# 4. Iniciar servidor de desarrollo (Turbopack)
npm run dev
```

### 3.3. Scripts Principales (`package.json`)
| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia Next.js 16 en `http://localhost:3000` (Turbopack). |
| `npm run build` | Compila producción y valida TypeScript y todas las rutas. |
| `npm run lint` | Ejecuta ESLint sobre el proyecto web. |
| `npm run db:generate` | Regenera Prisma Client desde `prisma/schema.prisma`. |
| `npm run db:push` | Sincroniza el esquema Prisma con PostgreSQL (`lanahora_core`). |
| `npm run db:seed` | Inserta datos semilla iniciales en PostgreSQL. |
| `npm run db:etl` | Ejecuta el ETL de migración desde SQL Server (`dcLanAhora`) a PostgreSQL. |
| `npm run db:studio` | Abre Prisma Studio para explorar tablas visualmente. |

### 3.4. URLs Locales
* **SystemCore Web:** `http://localhost:3000`
* **Health Check BD:** `http://localhost:3000/api/health/db`
* **LanaTienda:** `http://localhost:3000/tienda` *(o `http://tienda.localhost:3000`)*
* **Portales Web Móviles:** `/lanapp`, `/asesores`, `/rec`, `/rel`
* **Keycloak Admin:** `http://localhost:8080/admin` *(cuando corre Docker)*

---

## 4. Apps Móviles Flutter (`apps/`)

```bash
# LanApp Distribuidoras (iOS & Android)
cd apps/lanapp_distribuidora
flutter pub get && flutter analyze && flutter test

# Mi Oficina Virtual & Asesores (Ballast Design System 2026)
cd ../mi_oficina_virtual
flutter pub get && flutter analyze && flutter test
```

> Para conectar un dispositivo Android físico al servidor local Next.js por USB:
> `adb reverse tcp:3000 tcp:3000`

---

## 5. Estructura del Repositorio

```text
SystemCore_LH/
├── README.md                                # Índice maestro y arquitectura vigente
├── README_TECNICO.md                        # Especificación técnica y APIs
├── README_PUBLICO.md                        # Manual funcional para operación y DVs
├── GUIA_INSTALACION_WINDOWS.md              # Onboarding completo para Windows
├── GUIA_NUEVO_EQUIPO.md                     # Onboarding rápido para Linux Mint / Ubuntu
├── PRUEBAS_CIBERSEGURIDAD.md                # Bitácora oficial de seguridad y auditoría
├── PRESENTACION_EJECUTIVA.md                # Presentación ejecutiva del proyecto
├── .env.example                             # Plantilla de variables de entorno (sin secretos)
├── docker-compose.yml                       # PostgreSQL 16 (core-db) + Keycloak 26.8.2
├── Dockerfile                               # Imagen multi-etapa rootless (Node 20 Alpine)
├── INICIAR_SISTEMA.bat / iniciar_sistema.ps1 # Lanzador rápido en Windows
├── setup_linux.sh                           # Instalador base para Linux
├── prisma/
│   ├── schema.prisma                        # Modelo relacional PostgreSQL (SystemCore 2.0)
│   ├── seed.ts                              # Datos semilla para desarrollo
│   └── etl_from_sqlserver.ts                # ETL oficial desde respaldo legado SQL Server
├── keycloak/
│   └── data/import/lanahora-realm.json      # Realm IAM OIDC LanAhora
├── apps/
│   ├── lanapp_distribuidora/                # App Flutter Distribuidoras (iOS & Android)
│   └── mi_oficina_virtual/                  # App Flutter Asesores / Coordinadores (Ballast 2026)
├── docs/                                    # Documentación operativa, DevSecOps y arquitectura
├── scripts/
│   ├── iniciar_postgres.ps1                 # Arranque rápido de PostgreSQL 16 local Windows
│   └── notify.sh                            # Utilidad ADB de notificaciones en terminal Android
└── src/
    ├── proxy.ts                             # Proxy perimetral Next.js 16 (Zero Trust & Multi-dominio)
    ├── app/
    │   ├── api/
    │   │   ├── auth/                        # login, status, activate, reset-password, critical-otp
    │   │   ├── configuracion/               # sucursales y usuarios (CRUD RBAC)
    │   │   ├── financial/                   # datos operativos de cartera y reportes
    │   │   ├── health/db/                   # healthcheck de conectividad PostgreSQL
    │   │   ├── kyc/                         # validate-curp (SAT 69-B), ocr-ine, compare-faces, liveness
    │   │   ├── mobile/                      # distribuidoras & oficina-virtual (APIs endurecidas)
    │   │   ├── notifications/               # suscripciones Web Push VAPID
    │   │   ├── sync/                        # bus reactivo de sincronización Core
    │   │   └── tienda/                      # catalog, distribuidora, pedidos, proveedores + webhook HMAC
    │   ├── tienda/                          # E-Commerce LanaTienda + referencias
    │   ├── lanapp/ / asesores/ / rec/ / rel/ # Portales web complementarios
    │   └── page.tsx                         # Orquestador principal de SystemCore Web
    ├── components/                          # Módulos UI (Cartera, CRM, Mesa, Dispersión, RH, PLD, Tienda, etc.)
    ├── context/                             # CoreSyncContext (sincronización autenticada)
    ├── lib/                                 # auth, db (Prisma), rules, store, integrations, data, utils
    └── types/                               # Tipados TypeScript del dominio
```

---

*Política de seguridad: este repositorio nunca almacena archivos `.env.local`, contraseñas reales, respaldos `.bak`/`.sql` ni reportes `.xlsx` con datos personales de clientes (PII).*
