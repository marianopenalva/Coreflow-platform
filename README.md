# CoreFlow Platform

🇬🇧 [Read this in English](README.en.md)

![Versión](https://img.shields.io/badge/versi%C3%B3n-1.0.0-c0262d)
![Frontend](https://img.shields.io/badge/Frontend-React%20%2B%20Vite%20%2B%20TS-2563eb)
![Backend](https://img.shields.io/badge/Backend-NestJS%20%2B%20TS-e0234e)
![Base de datos](https://img.shields.io/badge/Datos-Supabase-3ecf8e)

Aplicación web full-stack para gestionar usuarios, sesiones autenticadas con JWT y datos persistentes en la nube mediante una arquitectura desacoplada en tres capas. El cliente web en React y TypeScript se comunica a través de una API REST modular en NestJS con persistencia en Supabase, desplegados de forma independiente en producción.

Autor: **Mariano Penalva Vázquez**

---

![Captura de la landing page](https://i.imgur.com/7zX8BAg.png)


## Características

- **Arquitectura desacoplada en tres capas**: separación estricta entre cliente web (React), API REST (NestJS) y base de datos en la nube (Supabase), sin exponer credenciales ni reglas de negocio en el navegador.
- **Autenticación y control de sesión con JWT**
  - Registro e inicio de sesión de usuarios validados en el servidor.
  - Firma y verificación de tokens mediante clave secreta (`JWT_SECRET`) en el backend.
  - Persistencia de sesión en cliente e inyección automática de cabeceras `Authorization: Bearer <token>` en cada petición protegida.
- **Cliente HTTP centralizado (`api.ts`)**: envoltorio único (`apiFetch`) sobre `fetch` que gestiona la URL base del entorno, cabeceras JSON, tokens de sesión y parseo homogéneo de respuestas y errores HTTP.
- **Backend modular con NestJS**: organización en módulos, controladores y servicios con tipado estricto en TypeScript, facilitando el mantenimiento y la incorporación de nuevas entidades sin acoplar el código.
- **Seguridad y configuración por entorno**: validación de datos en el servidor, políticas CORS explícitas para el dominio de producción en Vercel y gestión de secretos mediante variables de entorno.
- **Despliegue continuo en la nube**: frontend servido como SPA en **Vercel** y servidor Node.js/NestJS desplegado de forma autónoma en **Render**.
- **Escalabilidad preparada para crecer**: estructura modular lista para añadir nuevas rutas, roles, caché, pruebas automatizadas o escalar infraestructura sin reescribir la base del proyecto.

---

## Requisitos

- **Node.js** 18 o superior y **npm** (para ejecución en local).
- Cuenta y proyecto configurado en **Supabase** (base de datos y credenciales de conexión).
- Cuentas en **Vercel** y **Render** para el despliegue en la nube.

---

## Instalación

1. Clona este repositorio:
   ```bash
   git clone https://github.com/marianopenalva/coreflow-platform.git
   cd coreflow-platform
   ```
2. Instala las dependencias del servidor (backend):
   ```bash
   cd backend
   npm install
   ```
3. Instala las dependencias del cliente (frontend):
   ```bash
   cd ../frontend
   npm install
   ```

---

## Uso

### Ejecución en local

1. **Configurar y arrancar el backend (`backend/.env`):**
   Crea un archivo `.env` dentro de `backend` con el puerto, el secreto JWT y tus credenciales de Supabase:
   ```env
   PORT=3000
   JWT_SECRET=tu_clave_secreta_larga_y_aleatoria
   SUPABASE_URL=https://tu-proyecto.supabase.co
   SUPABASE_ANON_KEY=tu_clave_anon
   SUPABASE_SERVICE_ROLE_KEY=tu_clave_service_role
   ```
   Arranca el servidor en modo desarrollo:
   ```bash
   npm run start:dev
   ```

2. **Configurar y arrancar el frontend (`frontend/.env.local`):**
   Indica la dirección local de la API en el cliente:
   ```env
   VITE_API_URL=http://localhost:3000
   ```
   Lanza el servidor de desarrollo de Vite:
   ```bash
   npm run dev
   ```

### Despliegue en producción (Render + Vercel)

- **Backend en Render:**
  - *Root Directory*: `backend`
  - *Build Command*: `npm install && npm run build`
  - *Start Command*: `npm run start:prod`
  - *Environment Variables*: `JWT_SECRET` y variables de conexión de Supabase (`PORT` lo asigna Render automáticamente).
- **Frontend en Vercel:**
  - *Environment Variable*: `VITE_API_URL` apuntando a la URL pública de Render (sin `/` final).
  - Tras añadir o modificar `VITE_API_URL`, ejecutar un **Redeploy** para que Vite compile el valor dentro del paquete final.

---

## Cómo funciona

1. **Interfaz y estado (Frontend)**: el usuario interactúa con los componentes de React. Al iniciar sesión o navegar por vistas protegidas, el cliente recupera el token almacenado y delega las llamadas de red en `api.ts`.
2. **Petición HTTP y CORS**: el navegador envía la petición HTTPS al dominio de Render con la cabecera `Authorization`. NestJS comprueba el origen mediante CORS antes de procesar la ruta.
3. **Validación y lógica (Backend)**: los controladores de NestJS reciben la petición, verifican el token JWT y delegan las reglas de negocio en los servicios correspondientes.
4. **Persistencia (Supabase)**: el servidor consulta o actualiza los registros en Supabase usando sus variables de entorno privadas y devuelve una respuesta JSON tipada al frontend.
5. **Gestión de arranque en frío (*Cold Start*)**: al operar sobre el plan gratuito de Render, el contenedor hiberna tras periodos de inactividad; la primera petición tras el reposo activa de nuevo el servidor y restablece el tiempo de respuesta habitual.

---

## Estructura del proyecto

```text
coreflow-platform/
├── backend/                        # API REST en NestJS + TypeScript
│   ├── src/
│   │   ├── main.ts                 # Arranque del servidor, puerto dinámico y configuración CORS
│   │   ├── app.module.ts           # Módulo raíz de la aplicación
│   │   ├── auth/                   # Módulo de autenticación, login, registro y estrategia JWT
│   │   └── ...                     # Módulos, controladores y servicios de negocio
│   ├── package.json                # Scripts de compilación (build) y producción (start:prod)
│   └── tsconfig.json               # Configuración de TypeScript del servidor
└── frontend/                       # SPA en React + TypeScript + Vite
    ├── src/
    │   ├── api.ts                  # Cliente HTTP centralizado (VITE_API_URL + Bearer JWT)
    │   ├── main.tsx                # Punto de entrada de React
    │   ├── App.tsx                 # Enrutado y estructura principal de vistas
    │   ├── components/             # Componentes reutilizables de interfaz
    │   └── pages/                  # Vistas de la aplicación (login, panel, gestión, etc.)
    ├── index.html                  # Plantilla HTML raíz
    ├── package.json                # Dependencias y scripts de Vite
    └── vite.config.ts              # Configuración de empaquetado
```

---

## Escalabilidad y evolución

El diseño del proyecto permite ampliar tanto sus capacidades funcionales como su capacidad de carga sin rehacer la arquitectura base:

- **Escalabilidad funcional (código)**: la división modular de NestJS permite incorporar nuevos dominios, roles de usuario, permisos granulares o endpoints independientes añadiendo módulos aislados. En el frontend, centralizar `apiFetch` facilita sumar nuevas pantallas manteniendo un único punto de control para autenticación y errores.
- **Escalabilidad de infraestructura**: la separación entre alojamiento estático/SPA (Vercel) y servidor de API (Render) permite escalar cada capa por separado. Migrar el backend a una instancia sin hibernación elimina los *cold starts*, y añadir capas de caché o réplicas de lectura en Supabase soporta mayor concurrencia de usuarios.
- **Calidad y observabilidad**: la base en TypeScript deja preparado el terreno para ampliar baterías de tests unitarios y e2e con Jest/Playwright, así como integrar registro estructurado de logs y monitorización en producción.

---

## Convenciones y variables clave

- **Prefijo de entorno cliente**: todas las variables accesibles desde el navegador usan el prefijo `VITE_` (inyectadas en tiempo de compilación).
- **Cabecera de autenticación**: `Authorization: Bearer <JWT>`.
- **URL de producción (Frontend)**: `https://vercel-tfg.vercel.app`

---

## Versión

**1.0.0**: primera versión estable desplegada en producción.

---

## Autor

**Mariano Penalva Vázquez**

## Licencia

Proyecto desarrollado como Trabajo de Fin de Grado en Desarrollo de Aplicaciones Web (DAW).
