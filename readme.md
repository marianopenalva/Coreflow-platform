# TFG — Mariano Penalva Vázquez —— Full-Stack (React, TypeScript, NestJS y Supabase)

Este proyecto es el resultado de mi Trabajo de Fin de Grado. La idea detrás de la aplicación nace de querer montar una plataforma web completa, bien separada por capas y lista para funcionar de verdad en la nube, sin depender de tener un servidor casero encendido ni de mezclar lógica de interfaz con reglas de negocio o acceso directo a datos.

A grandes rasgos, el programa permite gestionar Administradores y usuarios (Alumnos), sesiones y datos persistentes a través de una interfaz web moderna que habla con una API propia. Todo el flujo —desde que alguien entra, se autentica y consulta o modifica información hasta que esa información queda guardada— pasa por una arquitectura pensada para que cada pieza tenga su sitio y sea fácil de mantener o ampliar el día de mañana.

---

## En qué consiste la aplicación

El sistema funciona como una aplicación web full-stack dividida en tres partes claras:

* **La parte visual y de interacción (Frontend):** Construida con **React**, **TypeScript** y **Vite**. Es lo que ve y usa el usuario en el navegador. Se encarga de pintar las vistas, gestionar el estado de la sesión en el cliente y mandar peticiones HTTP a la API a través de un cliente centralizado (`api.ts`), adjuntando el token de autenticación cuando toca.
* **El cerebro y las reglas del sistema (Backend):** Montado con **NestJS** y **TypeScript**. Aquí vive la lógica del servidor, la validación de datos, el control de acceso, la firma y comprobación de tokens JWT, la configuración de CORS y la comunicación con la base de datos. Organizarlo en módulos, controladores y servicios evita tener todo amontonado y hace que sea mucho más limpio leerlo y tocarlo.
* **La base de datos y los servicios en la nube (Supabase):** Se ocupa de guardar la información de forma persistente y de dar soporte de datos/autenticación sin tener que administrar a mano un servidor de base de datos desde cero.

```text
[ Navegador (React + Vite) ]
           │  HTTPS + JSON (Authorization: Bearer <JWT>)
           ▼
[ API REST (NestJS + TypeScript) ]
           │  Conexión por variables de entorno
           ▼
[ Supabase (Base de datos / Auth) ]
