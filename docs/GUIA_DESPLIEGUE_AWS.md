# Guía de Despliegue en AWS (Piloto Funcional: Web + PostgreSQL 16 + LanApp APK)

Esta guía despliega la plataforma web (Next.js 16 + Prisma + PostgreSQL 16) con **HTTPS automático (Caddy / Let's Encrypt)** en AWS y compila el **APK Release de LanApp Distribuidora** conectado por HTTPS.

---

## 1. Requisitos en AWS
1. **Región recomendada:** `us-east-2` (Ohio) o `us-east-1` (N. Virginia).
2. **Dominio de prueba en Route 53** (ej. `tudominioprueba.com`).
3. **Instancia EC2:**
   - **SO:** Ubuntu Server 24.04 LTS (64-bit x86)
   - **Tipo:** `t3.medium` (2 vCPU, 4 GB RAM — cómodo para compilar Docker y correr Next.js + Caddy)
   - **Disco:** 30 GB `gp3`
   - **Security Group (puertos entrantes):**
     - `22` (SSH — restringido a **Mi IP**)
     - `80` (HTTP — `0.0.0.0/0`, necesario para renovación automática SSL Let's Encrypt)
     - `443` (HTTPS — `0.0.0.0/0`, tráfico cifrado Web + LanApp)
4. **Base de datos PostgreSQL 16 (elige una opción):**
   - **Opción A (más rápida y barata para piloto):** Usar el contenedor `core-db` incluido en `docker-compose.prod.yml` (`--profile local-db`).
   - **Opción B (recomendada para crecer):** Crear **Amazon RDS PostgreSQL 16** (`db.t4g.micro`, privado dentro de la misma VPC que el EC2).
5. **DNS en Route 53:**
   - En tu Hosted Zone crea un registro **A**: `app.tudominioprueba.com` → **Elastic IP** de tu EC2 *(y opcionalmente `tienda.tudominioprueba.com` → la misma Elastic IP)*.

---

## 2. Preparar el servidor Ubuntu (EC2)

Conéctate por SSH al EC2 y ejecuta:

```bash
# Instalar Docker y Docker Compose plugin
sudo apt update && sudo apt install -y ca-certificates curl git
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
newgrp docker

# Clonar repositorio en rama develop
git clone -b develop https://github.com/CarlosMartinezLH/SystemCore_LH.git
cd SystemCore_LH
```

---

## 3. Crear `.env.production` en el EC2

```bash
cp .env.example .env.production
nano .env.production
```

Completa los valores clave:

```env
APP_DOMAIN=app.tudominioprueba.com
TLS_EMAIL=tu_correo@lanahora.com
NEXT_PUBLIC_SITE_URL=https://app.tudominioprueba.com
FORCE_HTTPS=true

# Si usas Opción A (Postgres local en Docker --profile local-db):
CORE_DB_NAME=lanahora_core
CORE_DB_USER=lanahora
CORE_DB_PASSWORD=CAMBIA_ESTA_CONTRASENA_SEGURA_32_CHARS
DATABASE_URL="postgresql://lanahora:CAMBIA_ESTA_CONTRASENA_SEGURA_32_CHARS@core-db:5432/lanahora_core?schema=public"

# Si usas Opción B (AWS RDS):
# DATABASE_URL="postgresql://lanahora:TU_PASS@tu-rds.xxxx.us-east-2.rds.amazonaws.com:5432/lanahora_core?schema=public&sslmode=require"

# Genera un JWT_SECRET nuevo con: openssl rand -hex 32
JWT_SECRET=PEGA_AQUI_EL_HEX_DE_64_CARACTERES

# Clave temporal de piloto para DVs que aún no activan su contraseña propia
LANAPP_PILOT_DEFAULT_PASS=LanAhoraPiloto2026!

# Integraciones opcionales (Nubarium, SMTP, WhatsApp, GA4)
NUBARIUM_USERNAME=
NUBARIUM_PASSWORD=
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
NEXT_PUBLIC_WHATSAPP_NUMBER=528446011797
```

---

## 4. Levantar en AWS con HTTPS automático

```bash
# Opción A (Todo en 1 EC2 con PostgreSQL 16 incluido):
docker compose -f docker-compose.prod.yml --profile local-db up -d --build

# Opción B (Con AWS RDS externo):
docker compose -f docker-compose.prod.yml up -d --build
```

Sincronizar tablas de Prisma y cargar datos iniciales:

```bash
# Crear tablas en PostgreSQL
docker exec -it lanahora-web npx prisma db push

# Verificar salud de la base de datos y HTTPS:
curl -I https://app.tudominioprueba.com/api/health/db
```

### Migrar tus datos reales desde tu PostgreSQL local (Windows) al AWS
Desde tu PC en Windows, exporta tu `lanahora_core` local y súbelo al EC2:

```powershell
& "C:\DevTools\pgsql\bin\pg_dump.exe" -h 127.0.0.1 -p 5432 -U lanahora -d lanahora_core -Fc -f lanahora_core.dump
scp -i tu-llave.pem lanahora_core.dump ubuntu@TU_IP_EC2:~/SystemCore_LH/
```

En el EC2, importa el dump dentro del PostgreSQL:

```bash
docker cp lanahora_core.dump lanahora-core-db:/tmp/lanahora_core.dump
docker exec -it lanahora-core-db pg_restore -U lanahora -d lanahora_core --clean --if-exists /tmp/lanahora_core.dump
```

---

## 5. Compilar el APK Release de LanApp Distribuidora apuntando a AWS

En tu PC de Windows, ejecuta el script oficial:

```powershell
.\scripts\build_lanapp_apk.ps1 -ApiUrl "https://app.tudominioprueba.com"
```

El archivo compilado queda en:
`apps\lanapp_distribuidora\build\app\outputs\flutter-apk\app-release.apk`

Instálalo en cualquier teléfono Android y entra con cualquier `#Distribuidora` existente en PostgreSQL + tu `LANAPP_PILOT_DEFAULT_PASS` (o usa **"Activar mi cuenta"** para crear su contraseña real con hash `scrypt`).
