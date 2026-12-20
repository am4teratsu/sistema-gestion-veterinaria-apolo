# Sistema de Gestión Clínica y Control Epidemiológico Veterinario Apolo

## 1. Descripción del proyecto

El **Sistema de Gestión Clínica y Control Epidemiológico Veterinario Apolo** es una aplicación web diseñada para centralizar la administración básica de una clínica veterinaria, incluyendo el registro de tutores, mascotas, agendamiento de citas, gestión de veterinarios y control de acceso mediante roles.

---

## 2. Funcionalidades implementadas

- **Autenticación y control de acceso:** Inicio y cierre de sesión con correo electrónico y contraseña mediante Supabase Auth, verificación de perfil en `public.profiles` y protección de rutas privadas.
- **Gestión de tutores:** Registro, búsqueda, consulta de perfil con sus mascotas vinculadas y edición de datos (nombre completo, documento único, teléfono y correo electrónico opcional).
- **Gestión de mascotas:** Registro, búsqueda, consulta de detalle, edición y vinculación obligatoria a un tutor existente.
- **Catálogo de especies y razas:** Lista desplegable de especies (`Perro`, `Gato`, `Conejo`, `Otra`) con filtrado dinámico de razas desde `src/constants/catalogs.ts` y captura manual opcional cuando se selecciona `Otra`.
- **Gestión de citas veterinarias:** Programación de citas seleccionando tutor, mascota filtrada por tutor, veterinario activo desde Supabase, fecha (sin permitir fechas pasadas), hora y motivo; listado ordenado cronológicamente, prevención de choques de horario por veterinario y actualización de estado (`Programada`, `Atendida`, `Cancelada`).
- **Administración de veterinarios (solo administradores):** Registro, búsqueda, edición de nombre y especialidad, y activación o desactivación lógica.

---

## 3. Roles y permisos

La autenticación se realiza con **Supabase Auth** y la autorización se valida mediante `public.profiles` y políticas **Row Level Security (RLS)** en PostgreSQL. Ambos roles comparten acceso a los registros operativos de toda la clínica.

| Capacidad | Administrador (`admin`) | Veterinario (`veterinarian`) |
| :--- | :---: | :---: |
| Acceso a Inicio, Tutores, Mascotas y Citas | Sí | Sí |
| Gestión de tutores, mascotas y citas | Sí | Sí |
| Consulta del catálogo de veterinarios | Sí | Sí |
| Acceso al módulo de Veterinarios | Sí | No |
| Registro, edición y activación/desactivación de veterinarios | Sí | No |

---

## 4. Tecnologías utilizadas

- **React** (`^19.3.1`) y **React DOM** (`^19.3.1`)
- **TypeScript** (`~7.0.2`)
- **Vite** (`^8.4.0`) y `@vitejs/plugin-react` (`^6.3.0`)
- **React Router** (`react-router-dom` `^7.18.7`)
- **Lucide React** (`^1.87.0`)
- **CSS tradicional** (`src/index.css` y `src/styles/modules.css`, sin Tailwind CSS)
- **Supabase** (`@supabase/supabase-js` `^2.120.0`), **PostgreSQL**, **Supabase Auth** y **Row Level Security (RLS)**
- **gRPC** (`@grpc/grpc-js`), **Protocol Buffers** y un gateway local con **Express**
- **SignalR** (`@microsoft/signalr`) y un Hub en **ASP.NET Core 8** para actualizaciones en tiempo real
- **Oxlint** (`^1.94.0`)

---

## 5. Estructura del proyecto

```text
├── docs/
│   └── PROJECT_CONTEXT.md                     # Documentación interna de contexto y alcance
├── grpc/
│   ├── proto/veterinaria.proto                # Contrato del servicio gRPC
│   ├── server.mjs                             # Servidor de consultas conectado a Supabase
│   ├── gateway.mjs                            # Cliente gRPC y gateway para el navegador
│   └── load-proto.mjs                         # Carga compartida del contrato Protobuf
├── signalr/
│   ├── start.mjs                              # Inicia el servidor .NET con .env.local
│   └── Apolo.Realtime/                        # Hub SignalR y validación de sesión
├── src/
│   ├── assets/                                # Recursos gráficos (logo-web.png)
│   ├── components/                            # Header, Sidebar, Layout, NavIcon, ProtectedRoute, RoleRoute
│   ├── constants/                             # Catálogo centralizado de especies y razas (catalogs.ts)
│   ├── contexts/                              # Contexto de autenticación, sesión y rol (AuthContext.tsx)
│   ├── pages/                                 # LoginPage, WelcomePage, ClientsPage, PetsPage, AppointmentsPage, VeterinariansPage
│   ├── services/                              # Cliente único de Supabase (supabaseClient.ts) y servicios de datos
│   ├── styles/                                # Estilos compartidos de formularios, tablas y alertas
│   ├── types/                                 # Interfaces TypeScript
│   └── utils/                                 # Configuración de navegación por rol y validadores
├── supabase/
│   └── SETUP_DATABASE.sql                     # Script SQL único (instalación nueva y actualización)
├── .env.example                               # Plantilla de variables de entorno
├── .gitignore                                 # Exclusión de archivos locales y credenciales
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 6. Base de datos

La base de datos en PostgreSQL utiliza claves primarias **UUID**, **claves foráneas** y **RLS** habilitado en todas las tablas:

- **`public.profiles`**: Perfiles vinculados a `auth.users(id)` con rol `admin` o `veterinarian`. Un trigger crea automáticamente el perfil con rol `veterinarian` al registrar una cuenta en Supabase Auth.
- **`public.clients`**: Tutores con documento único y correo opcional validado.
- **`public.pets`**: Mascotas vinculadas a su tutor (`owner_id` → `clients.id`).
- **`public.veterinarians`**: Catálogo de veterinarios con estado `is_active`. No incluye registros predeterminados; el administrador registra los profesionales desde la aplicación.
- **`public.appointments`**: Citas vinculadas a mascota (`pet_id` → `pets.id`) y veterinario (`veterinarian_id` → `veterinarians.id`), con índice único para evitar choques de horario en citas activas.
- **`public.consultations`, `public.pet_allergies`, `public.vaccinations`**: Tablas base incluidas en el esquema relacional para la continuidad del sistema.

---

## 7. Requisitos previos

- **Node.js** y **npm** instalados en el equipo local.
- Una cuenta y proyecto en **Supabase**.

---

## 8. Instalación desde cero

Sigue estos pasos en orden para instalar y ejecutar la aplicación en una base de datos nueva:

1. **Clonar el repositorio:**
   ```bash
   git clone <URL_DEL_REPOSITORIO>
   cd Proyecto_Veterinaria
   ```
2. **Instalar dependencias:**
   ```bash
   npm install
   ```
3. **Crear el archivo de variables de entorno:**
   Copia `.env.example` como `.env.local` en la raíz del proyecto.
4. **Configurar las credenciales propias de Supabase:**
   Deja preparado `.env.local` con tus valores reales (sin comillas adicionales):
   ```env
   VITE_SUPABASE_URL=https://tu-proyecto-ejemplo.supabase.co
   VITE_SUPABASE_ANON_KEY=tu_clave_publica_anon_o_publishable_ejemplo
   ```
5. **Crear un proyecto nuevo en Supabase:**
   En [Supabase](https://supabase.com/dashboard), crea el proyecto y obtén la **Project URL** y la clave pública **anon / publishable** en **Project Settings → API** (o **Connect**). Completa con esos valores tu archivo `.env.local`.
6. **Ejecutar únicamente `supabase/SETUP_DATABASE.sql`:**
   En tu proyecto de Supabase, abre **SQL Editor → New query**, pega el contenido completo de `supabase/SETUP_DATABASE.sql` y haz clic en **Run**. Este archivo es idempotente: crea toda la estructura en una base de datos vacía y también actualiza de forma segura una instalación anterior de Apolo sin perder información ni duplicar registros.
7. **Crear el primer usuario y asignarle el rol de administrador:**
   - En Supabase, ve a **Authentication → Users → Add user → Create new user**.
   - Ingresa correo electrónico y contraseña, marca **Auto Confirm User** y crea el usuario. Al crearse, el trigger le asignará automáticamente el rol `veterinarian` y su nombre inicial en `public.profiles`.
   - En **SQL Editor**, ejecuta la siguiente consulta reemplazando `'correo-del-administrador@ejemplo.com'` por el correo de tu usuario administrador (y opcionalmente actualiza su `full_name` completo):
     ```sql
     UPDATE public.profiles p
     SET
       role = 'admin',
       full_name = 'Nombre Completo del Administrador'
     FROM auth.users u
     WHERE p.id = u.id
       AND lower(u.email) = lower('correo-del-administrador@ejemplo.com');
     ```
   - Verifica el resultado con:
     ```sql
     SELECT p.id, u.email, p.full_name, p.role
     FROM public.profiles p
     JOIN auth.users u ON u.id = p.id
     ORDER BY p.role ASC, u.email ASC;
     ```
8. **Ejecutar la aplicación:**
   ```bash
   npm run dev:all
   ```

   Este comando inicia el servidor gRPC, el gateway HTTP local, el Hub SignalR
   y Vite. Abre la URL mostrada por Vite y utiliza el módulo **Consulta gRPC**
   para recuperar las mascotas de un tutor.

> **Nota sobre cuentas adicionales:** Todo nuevo usuario creado en Supabase Authentication recibe automáticamente el rol `veterinarian`. Ninguna cuenta se promueve a `admin` de forma automática. Si ejecutas `supabase/SETUP_DATABASE.sql` sobre una instalación existente, se conservan todos los datos y roles ya asignados.

---

## 9. Comandos disponibles

Definidos en `package.json`:

- `npm install`: instala las dependencias del proyecto.
- `npm run dev`: inicia el servidor local de desarrollo con Vite.
- `npm run grpc:server`: inicia el servicio gRPC en `127.0.0.1:50051`.
- `npm run grpc:gateway`: inicia el cliente/gateway en `127.0.0.1:3001`.
- `npm run grpc:test`: comprueba el contrato y la autenticación del servicio.
- `npm run signalr:server`: inicia el Hub SignalR en `127.0.0.1:5080`.
- `npm run dev:all`: inicia gRPC, gateway, SignalR y Vite en una sola terminal.
- `npm run build`: ejecuta la verificación de tipos TypeScript (`tsc -b`) y genera la compilación de producción.
- `npm run preview`: previsualiza localmente la compilación de producción.
- `npm run lint`: ejecuta la verificación estática del código con Oxlint.

---

## 10. Seguridad

- **Credenciales y variables de entorno:** El archivo `.gitignore` excluye `.env`, `.env.*` y `*.local` (manteniendo únicamente `.env.example` como plantilla con valores ficticios). El frontend solo usa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`; nunca se utiliza `service_role`.
- **Control de acceso mediante RLS:** Las tablas están protegidas en PostgreSQL mediante políticas basadas en `public.is_admin()` y `public.has_clinical_role()`.
- **Separación de roles:** Solo el rol `admin` puede acceder a `/veterinarios` e insertar o actualizar registros en `public.veterinarians`. Los usuarios con rol `veterinarian` solo pueden consultar el catálogo y gestionar clientes, mascotas y citas. Ningún usuario puede modificar su propio rol desde la interfaz web.

---

## 11. Servicio gRPC de consulta

El sistema implementa el método `ListPetsByOwner`, definido mediante Protocol
Buffers en `grpc/proto/veterinaria.proto`. Recibe el UUID de un tutor y devuelve
sus datos junto con la colección tipada de mascotas asociadas.

```text
React
  └─ GET /api/grpc/owners/:ownerId/pets
       └─ Gateway Node (cliente gRPC)
            └─ ListPetsByOwner
                 └─ Servidor gRPC
                      └─ Supabase / PostgreSQL
```

El navegador no se conecta directamente al puerto gRPC. El gateway recibe la
petición de React, invoca el servicio gRPC y transforma la respuesta a JSON para
la interfaz. El token de la sesión se envía como metadato `authorization`; el
servidor lo reutiliza al consultar Supabase, por lo que se mantienen las
políticas RLS. No se utiliza la clave `service_role`.

Para demostrarlo:

1. Ejecuta `npm run dev:all`.
2. Inicia sesión en Apolo.
3. Abre **Consulta gRPC**.
4. Selecciona un tutor y pulsa **Consultar mascotas**.
5. La tabla resultante corresponde a la respuesta de `ListPetsByOwner`.

---

## 12. Actualización de citas con SignalR

El módulo de Citas se conecta al Hub `AppointmentHub` de ASP.NET Core. Cuando
una sesión crea una cita o cambia su estado, publica el evento
`AppointmentChanged`. El Hub lo transmite a las demás sesiones conectadas y
estas vuelven a recuperar el listado sin recargar manualmente la página.

```text
Navegador A cambia una cita
  └─ PublishAppointmentChange
       └─ Hub SignalR
            └─ AppointmentChanged
                 └─ Navegador B actualiza el listado
```

El cliente envía el access token de Supabase al conectarse. El Hub valida el
token contra Supabase Auth antes de aceptar la conexión. Si SignalR no está
disponible, las operaciones principales siguen guardándose en Supabase; solo se
pierde la notificación instantánea.

Para demostrarlo:

1. Ejecuta `npm run dev:all`.
2. Abre Apolo en dos ventanas e inicia sesión en ambas.
3. Entra en **Citas** en las dos ventanas y verifica el indicador
   `SignalR: conectado`.
4. Registra una cita o cambia su estado en la primera ventana.
5. La segunda ventana actualizará la tabla y mostrará una notificación sin
   recargar la página.

---

## 13. Equipo de desarrollo

- [coral2720](https://github.com/coral2720) — Colaborador del proyecto.
