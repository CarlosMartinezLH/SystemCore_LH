# 🐧 LanAhora - Guía de Instalación Rápida para Linux Mint / Ubuntu

Esta guía te permite poner en marcha el **Sistema Core Web** y la aplicación móvil **LanApp Distribuidora** en tu nueva instalación de **Linux Mint**.

---

## ⚡ Instalación en 1 Solo Paso (Automática)

Abre la terminal en Linux Mint (`Ctrl + Alt + T`) y ejecuta:

```bash
# 1. Clonar el repositorio
git clone https://github.com/CarlosMartinezLH/SystemCore_LH.git
cd SystemCore_LH

# 2. Dar permisos de ejecución y correr el instalador automático
chmod +x setup_linux.sh
./setup_linux.sh
```

El script `setup_linux.sh` hará todo por ti automáticamente:
1. Actualiza los repositorios de Linux Mint e instala dependencias (`curl`, `build-essential`, `adb`, etc.).
2. Instala y configura **Java OpenJDK 17** (`JAVA_HOME`).
3. Instala **Node.js 20 LTS**.
4. Descarga y configura **Flutter SDK**.
5. Crea `.env.local` desde la plantilla segura `.env.example` (luego completa tus llaves reales desde tu bóveda de secretos).
6. Instala los módulos de `npm install`, genera el cliente Prisma (`npm run db:generate`) y ejecuta `flutter pub get`.
7. Crea un acceso directo en tu Escritorio (`LanAhora_SystemCore.desktop`) y el script `iniciar_sistema.sh`.

---

## 🚀 Cómo Iniciar el Sistema en Linux Mint

Una vez terminada la instalación, puedes arrancar el sistema con cualquiera de estas opciones:

### Opción A (Recomendada):
Doble clic en el icono **LanAhora SystemCore** en tu Escritorio de Linux Mint.

### Opción B (Desde Terminal):
```bash
cd SystemCore_LH
./iniciar_sistema.sh
```

### Opción C (Comando estándar):
```bash
cd SystemCore_LH
npm run dev
```

Abre tu navegador (Chrome o Firefox) en: **http://localhost:3000**

---

## 📱 Compilar y Probar LanApp Distribuidora en Linux Mint

Conecta tu celular (Samsung Galaxy S25 Ultra u otro Android) por cable USB a tu laptop con Linux Mint:

```bash
cd SystemCore_LH/apps/lanapp_distribuidora

# 1. Verificar que tu celular sea detectado
adb devices

# 2. Compilar e instalar directamente en el teléfono
flutter run

# O compilar el paquete APK:
flutter build apk --debug
```

---

## 🔑 Variables de Entorno (`.env.local`)

Por seguridad, el repositorio **no almacena contraseñas ni llaves reales**. Copia la plantilla oficial y solicita las credenciales vigentes al administrador de infraestructura:

```bash
cp .env.example .env.local
```

Variables requeridas en `.env.local`:
- `DATABASE_URL` — Cadena de conexión a PostgreSQL 16 (`lanahora_core`)
- `JWT_SECRET` — Secreto HMAC-SHA256 (mínimo 64 caracteres hex)
- `NUBARIUM_USERNAME` / `NUBARIUM_PASSWORD` — Validación CURP / RENAPO / Biometría
- `KEYCLOAK_URL` / `KEYCLOAK_REALM` / `KEYCLOAK_CLIENT_ID` / `KEYCLOAK_CLIENT_SECRET`
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT`
- `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM`
