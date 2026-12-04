# Sistema de Gestión Veterinaria Apolo

## 1. Descripción del proyecto

El **Sistema de Gestión Veterinaria Apolo** es una aplicación web académica desarrollada como Producto Mínimo Viable (MVP) para centralizar la operación básica de una clínica veterinaria. El sistema busca reemplazar el registro disperso de información mediante una plataforma única para administrar tutores, mascotas, citas médicas y el catálogo de veterinarios, incorporando autenticación de usuarios y control de acceso basado en roles.

---

## 2. Funcionalidades implementadas

Actualmente, la aplicación incluye las siguientes capacidades verificadas en el código fuente:

- **Autenticación y control de sesión:** Inicio y cierre de sesión con correo electrónico y contraseña mediante Supabase Auth, protección de rutas privadas y verificación de perfil antes de habilitar el acceso a los módulos.
- **Gestión de tutores:** Registro, búsqueda, consulta de perfil con sus mascotas asociadas y edición de datos de clientes (nombre completo, número de documento único, teléfono y correo electrónico opcional).
- **Gestión de mascotas:** Registro, búsqueda, consulta de detalle, edición y vinculación obligatoria con un tutor existente.
- **Catálogo centralizado de especies y razas:** Selección de especie mediante lista desplegable (`Perro`, `Gato`, `Conejo` u `Otra`) con filtrado dinámico de razas desde constantes TypeScript en `src/constants/catalogs.ts` y soporte para especie y raza manual cuando se selecciona `Otra`.
- **Gestión de citas veterinarias:** Agendamiento de citas seleccionando tutor, mascota filtrada por tutor, veterinario activo desde base de datos, fecha (bloqueando fechas pasadas), hora y motivo. Incluye listado ordenado cronológicamente, búsqueda, prevención de conflictos de horario por veterinario y actualización de estado (`Programada`, `Atendida`, `Cancelada`).
- **Administración de veterinarios (solo administradores):** Registro, búsqueda, edición de nombre y especialidad, y activación o desactivación lógica sin eliminación física.

---

## 3. Roles y permisos

La autenticación se gestiona mediante **Supabase Auth** y la autorización se controla a través de la tabla `public.profiles` junto con políticas de **Row Level Security (RLS)** en PostgreSQL y validación de rutas en el frontend. Ambos roles comparten el acceso operativo a los registros de toda la clínica.

| Capacidad | Administrador (`admin`) | Veterinario (`veterinarian`) |
| :--- | :---: | :---: |
| Acceso a Inicio, Tutores, Mascotas y Citas | Sí | Sí |
| Consulta y gestión de tutores, mascotas y citas | Sí | Sí |
| Consulta del catálogo de veterinarios (para citas nuevas y previas) | Sí | Sí |
| Acceso al módulo administrativo de Veterinarios | Sí | No |
| Registro, edición y activación/desactivación de veterinarios | Sí | No |

---

## 4. Tecnologías utilizadas

Las tecnologías y dependencias utilizadas en el proyecto corresponden a las declaradas en `package.json` y los archivos de configuración:

- **React** (`^19.3.1`) y **React DOM** (`^19.3.1`): construcción de la interfaz de usuario.
- **TypeScript** (`~7.0.2`): tipado estático en componentes, servicios, tipos y catálogos.
- **Vite** (`^8.4.0`) y `@vitejs/plugin-react` (`^6.3.0`): entorno de desarrollo y empaquetado de producción.
- **React Router** (`react-router-dom` `^7.18.7`): enrutamiento y protección de rutas por sesión y rol.
- **Lucide React** (`^1.87.0`): iconografía de la interfaz.
- **CSS tradicional**: hojas de estilo propias y variables CSS en `src/index.css` y `src/styles/modules.css` (el proyecto no utiliza Tailwind CSS).
- **Supabase** (`@supabase/supabase-js` `^2.120.0`): cliente para PostgreSQL, Supabase Auth y consumo de tablas protegidas por Row Level Security (RLS).
- **Oxlint** (`^1.94.0`): verificación estática de código.

---

## 5. Arquitectura y estructura del proyecto

```text
├── docs/
│   ├── PROJECT_CONTEXT.md                     # Contexto general y lineamientos del proyecto
│   └── ROLES_AND_VETERINARIANS_SETUP.md       # Guía de configuración de roles y primer administrador
├── src/
│   ├── components/
│   │   ├── Header.tsx / Header.css            # Encabezado superior, usuario activo y cierre de sesión
│   │   ├── Layout.tsx / Layout.css            # Estructura principal con sidebar y área de contenido
│   │   ├── NavIcon.tsx                        # Mapeo de iconos de navegación con Lucide React
│   │   ├── ProtectedRoute.tsx                 # Guardia de rutas que exige sesión y perfil válido
│   │   ├── RoleRoute.tsx                      # Guardia de rutas restringidas por rol
│   │   └── Sidebar.tsx / Sidebar.css          # Menú lateral filtrado según el rol del usuario
│   ├── constants/
│   │   └── catalogs.ts                        # Catálogo centralizado de especies y razas
│   ├── contexts/
│   │   └── AuthContext.tsx                    # Estado global de sesión, perfil y rol desde Supabase
│   ├── pages/
│   │   ├── AppointmentsPage.tsx               # Gestión y listado cronológico de citas
│   │   ├── ClientsPage.tsx                    # Registro, edición, búsqueda y perfil de tutores
│   │   ├── LoginPage.tsx / LoginPage.css      # Inicio de sesión con correo y contraseña
│   │   ├── PetsPage.tsx                       # Registro, edición, detalle y catálogo de mascotas
│   │   ├── VeterinariansPage.tsx              # Administración de veterinarios (solo admin)
│   │   └── WelcomePage.tsx / WelcomePage.css  # Vista de bienvenida y accesos según rol
│   ├── services/
│   │   ├── appointmentService.ts              # Operaciones CRUD de citas en Supabase
│   │   ├── clientService.ts                   # Operaciones de tutores en Supabase
│   │   ├── index.ts                           # Exportación centralizada de servicios
│   │   ├── petService.ts                      # Operaciones de mascotas en Supabase
│   │   ├── profileService.ts                  # Consulta del perfil y rol del usuario autenticado
│   │   ├── supabaseClient.ts                  # Instancia única y reutilizable del cliente Supabase
│   │   └── veterinarianService.ts             # Gestión del catálogo de veterinarios en Supabase
│   ├── styles/
│   │   └── modules.css                        # Estilos compartidos para formularios, tablas y alertas
│   ├── types/
│   │   └── index.ts                           # Interfaces y tipos TypeScript del dominio y navegación
│   ├── utils/
│   │   ├── navigation.ts                      # Definición de rutas del menú y filtrado por rol
│   │   └── validators.ts                      # Validadores de correo, fechas y formato de hora
│   ├── App.tsx                                # Definición de rutas públicas, privadas y por rol
│   ├── index.css                              # Variables de diseño y estilos globales
│   └── main.tsx                               # Punto de entrada de React
├── supabase/
│   ├── migrations/
│   │   ├── 202612040001_initial_mvp_schema.sql      # Esquema relacional inicial
│   │   ├── 202612040002_enable_rls_policies.sql     # Políticas RLS iniciales
│   │   └── 202612040003_roles_and_veterinarians.sql # Perfiles, roles, veterinarios y RLS por rol
│   └── SETUP_DATABASE.sql                     # Script consolidado del esquema inicial
├── .env.example                               # Plantilla de variables de entorno requeridas
├── .gitignore                                 # Exclusión de archivos locales y credenciales
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

### Responsabilidad de los directorios principales

- **`src/components/`**: Componentes reutilizables de estructura, navegación y protección de rutas.
- **`src/pages/`**: Vistas principales correspondientes a cada módulo operativo y pantalla de acceso.
- **`src/services/`**: Capa de comunicación con Supabase y cliente configurado en un único punto (`supabaseClient.ts`).
- **`src/constants/`**: Catálogos estáticos tipados en TypeScript.
- **`src/contexts/`**: Contexto de autenticación que sincroniza sesión, perfil y rol.
- **`src/types/` y `src/utils/`**: Contratos de datos y funciones auxiliares de validación y navegación.
- **`supabase/`**: Migraciones SQL versionadas y script inicial de base de datos.

---

## 6. Base de datos

La base de datos está alojada en **PostgreSQL (Supabase)**, utiliza identificadores **UUID** como claves primarias, **claves foráneas** para garantizar la integridad referencial y **Row Level Security (RLS)** habilitado en todas las tablas.

### Tablas utilizadas en este entregable

| Tabla | Propósito | Relaciones principales |
| :--- | :--- | :--- |
| `public.profiles` | Almacena el nombre y rol (`admin` o `veterinarian`) de cada cuenta autenticada. | `id` referencia a `auth.users(id)`. |
| `public.clients` | Registra tutores con documento único y correo opcional validado. | Entidad padre de `public.pets`. |
| `public.pets` | Registra mascotas vinculadas a su tutor. | `owner_id` referencia a `public.clients(id)`. |
| `public.veterinarians` | Catálogo de veterinarios con estado lógico `is_active`. | Entidad padre de `public.appointments`. |
| `public.appointments` | Registra citas veterinarias con estado (`Programada`, `Atendida`, `Cancelada`) e índice único para evitar choques de horario en citas activas. | `pet_id` referencia a `public.pets(id)`; `veterinarian_id` referencia a `public.veterinarians(id)`. |

### Relaciones y políticas RLS

- **Usuarios y perfiles:** Un trigger sobre `auth.users` crea automáticamente un perfil en `public.profiles` con rol predeterminado `veterinarian`. Los usuarios solo pueden leer su propio perfil y no pueden modificar roles desde el frontend.
- **Tutores y mascotas:** Cada mascota pertenece obligatoriamente a un tutor registrado (`clients.id`).
- **Mascotas y citas / Veterinarios y citas:** Cada cita se vincula tanto con la mascota (`pet_id`) como con el veterinario asignado (`veterinarian_id`), manteniendo `veterinarian_name` sincronizado por compatibilidad con registros previos.
- **Políticas RLS:** Todas las operaciones están bloqueadas para usuarios sin sesión o sin perfil válido. Las funciones `SECURITY DEFINER` (`public.is_admin()` y `public.has_clinical_role()`, con `search_path` vacío y permisos restringidos a `authenticated`) garantizan que ambos roles operen sobre `clients`, `pets` y `appointments`, mientras que únicamente `admin` puede crear o modificar registros en `veterinarians`.

---

## 7. Requisitos previos

- **Node.js** y **npm** instalados en el equipo local.
- Una cuenta y un proyecto activo en **Supabase**.
- Navegador web moderno para ejecutar la interfaz en desarrollo.

---

## 8. Instalación y configuración

1. Clonar el repositorio:
   ```bash
   git clone <URL_DEL_REPOSITORIO>
   ```
2. Ingresar a la carpeta del proyecto:
   ```bash
   cd Proyecto_Veterinaria
   ```
3. Instalar las dependencias:
   ```bash
   npm install
   ```
4. Crear el archivo `.env.local` en la raíz del proyecto a partir de `.env.example`.
5. Configurar las variables de entorno requeridas por Vite y `src/services/supabaseClient.ts` (reemplazando los valores ficticios por los de tu proyecto):
   ```env
   VITE_SUPABASE_URL=https://tu-proyecto-ficticio.supabase.co
   VITE_SUPABASE_ANON_KEY=tu_clave_publica_anon_o_publishable_ficticia
   ```
6. Aplicar las migraciones SQL en Supabase (ver sección siguiente).
7. Crear el usuario inicial en Supabase Authentication y asignar el rol `admin` mediante SQL.
8. Ejecutar la aplicación:
   ```bash
   npm run dev
   ```

---

## 9. Configuración de Supabase

### Creación del proyecto y obtención de credenciales

1. Accede al panel de Supabase y crea un nuevo proyecto.
2. Ingresa a **Project Settings → API** (o **Connect**).
3. Copia el valor de **Project URL** para `VITE_SUPABASE_URL` y la clave pública **anon / publishable** para `VITE_SUPABASE_ANON_KEY` en tu archivo `.env.local`. No utilices nunca la clave `service_role` en el frontend.

### Aplicación de migraciones SQL en orden

Desde **SQL Editor → New query** en Supabase, aplica los scripts según el estado de tu base de datos:

- **Base de datos nueva (sin tablas previas):**
  1. Ejecuta `supabase/SETUP_DATABASE.sql` (o en su lugar `202612040001_initial_mvp_schema.sql` seguido de `202612040002_enable_rls_policies.sql`).
  2. Ejecuta `supabase/migrations/202612040003_roles_and_veterinarians.sql`.
- **Base de datos que ya cuenta con el esquema inicial (migraciones 001 y 002 ya aplicadas):**
  - Ejecuta únicamente `supabase/migrations/202612040003_roles_and_veterinarians.sql`. No vuelvas a ejecutar `0001`, `0002` ni `SETUP_DATABASE.sql`.

Los permisos `GRANT EXECUTE` sobre las funciones auxiliares de roles ya están incluidos dentro de `202612040003_roles_and_veterinarians.sql`, por lo que no requieren configuración manual adicional.

### Creación de usuarios, perfiles automáticos y primer administrador

1. En Supabase, ve a **Authentication → Users → Add user → Create new user**.
2. Ingresa correo electrónico y contraseña, activa **Auto Confirm User** y guarda el usuario.
3. Al crearse la cuenta, el trigger `on_auth_user_created` genera automáticamente su registro en `public.profiles` con rol `veterinarian`.
4. Para convertir tu cuenta inicial en administrador, ejecuta en **SQL Editor** (reemplazando `MI_CORREO` por el correo de tu usuario):
   ```sql
   UPDATE public.profiles p
   SET role = 'admin'
   FROM auth.users u
   WHERE p.id = u.id
     AND lower(u.email) = lower('MI_CORREO');
   ```
5. Verifica el cambio ejecutando:
   ```sql
   SELECT p.id, u.email, p.full_name, p.role
   FROM public.profiles p
   JOIN auth.users u ON u.id = p.id
   ORDER BY p.role ASC, u.email ASC;
   ```

Puedes consultar el detalle completo de este procedimiento en `docs/ROLES_AND_VETERINARIANS_SETUP.md`.

---

## 10. Ejecución del proyecto

Los comandos disponibles en `package.json` son:

- **Instalar dependencias:**
  ```bash
  npm install
  ```
- **Ejecutar el servidor de desarrollo:**
  ```bash
  npm run dev
  ```
- **Generar la compilación de producción:**
  ```bash
  npm run build
  ```
- **Previsualizar la compilación de producción:**
  ```bash
  npm run preview
  ```
- **Ejecutar verificación estática de código:**
  ```bash
  npm run lint
  ```

---

## 11. Seguridad

- **Variables de entorno y credenciales:** Las claves de conexión se leen únicamente desde `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. El archivo `.gitignore` excluye `.env`, `.env.*` (excepto `.env.example`), `*.pem` y `*.key` para evitar exponer credenciales en el repositorio.
- **Sin claves privilegiadas en cliente:** El frontend utiliza exclusivamente la clave pública `anon / publishable`; nunca se emplea `service_role`.
- **Autorización respaldada en base de datos (RLS):** La visibilidad de la interfaz se refuerza en PostgreSQL mediante políticas RLS. Un usuario sin sesión o sin fila válida en `public.profiles` no recibe permisos de lectura ni escritura.
- **Protección de operaciones administrativas:** Solo los usuarios con rol `admin` pueden acceder a `/veterinarios` e insertar o actualizar registros en `public.veterinarians`. Los usuarios con rol `veterinarian` reciben acceso denegado en la ruta administrativa y sus intentos de escritura directa sobre `veterinarians` son rechazados por RLS. Ningún usuario puede modificar su propio rol desde la aplicación web.
