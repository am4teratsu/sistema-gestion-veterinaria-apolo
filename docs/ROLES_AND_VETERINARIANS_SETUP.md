# Configuración de Roles y Veterinarios en Supabase

Esta guía explica cómo aplicar la migración de roles y veterinarios en Supabase y cómo asignar manualmente el rol `admin` a tu cuenta inicial desde **Supabase SQL Editor**.

---

## 1. Ejecutar la migración SQL (sin duplicar migraciones previas)

> **Importante:** No vuelvas a ejecutar `202612040001_initial_mvp_schema.sql`, `202612040002_enable_rls_policies.sql` ni `SETUP_DATABASE.sql` sobre una base de datos que ya tiene esas tablas creadas.

1. Ingresa al panel de tu proyecto en Supabase.
2. Ve a **SQL Editor → New query**.
3. Copia y pega únicamente el contenido del archivo:
   - `supabase/migrations/202612040003_roles_and_veterinarians.sql`
4. Haz clic en **Run**.

Esta migración:
- Crea `public.profiles` con rol predeterminado `veterinarian`.
- Crea el trigger automático sobre `auth.users` para nuevas cuentas.
- Genera un perfil `veterinarian` para las cuentas existentes que aún no tengan perfil.
- Crea `public.veterinarians`, registra los veterinarios previos de `appointments` (sin duplicarlos) e inserta `Dra. Elena Vargas` y `Dr. Mateo Ruiz`.
- Agrega `appointments.veterinarian_id` y lo vincula con las citas existentes.
- Reemplaza las políticas RLS anteriores por políticas basadas en roles (`admin` y `veterinarian`).

---

## 2. Consultar los usuarios existentes en Supabase Authentication

Puedes revisar tu usuario desde el panel o directamente desde **SQL Editor**:

### Opción A: Desde el panel visual
1. Ve a **Authentication → Users** en el menú izquierdo de Supabase.
2. Ubica tu correo electrónico y revisa la columna **User UID** (UUID).

### Opción B: Mediante consulta SQL
Ejecuta en **SQL Editor**:

```sql
SELECT
  u.id AS user_uuid,
  u.email,
  p.full_name,
  p.role,
  u.created_at
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
ORDER BY u.created_at ASC;
```
69697d67-2927-4ec3-85de-9e68938ea001
---

## 3. Identificar tu UUID y asignar el rol `admin`

1. En los resultados de la consulta anterior, identifica tu correo electrónico y su `user_uuid`.
2. Reemplaza `'MI_CORREO'` por el correo real de tu cuenta en la siguiente consulta y ejecútala en **SQL Editor**:

```sql
UPDATE public.profiles p
SET role = 'admin'
FROM auth.users u
WHERE p.id = u.id
  AND lower(u.email) = lower('MI_CORREO');
```

> Si prefieres hacerlo directamente por UUID, reemplaza `'MI_UUID'` por el `user_uuid` obtenido:
> ```sql
> UPDATE public.profiles
> SET role = 'admin'
> WHERE id = 'MI_UUID';
> ```

---

## 4. Comprobar que el cambio se aplicó correctamente

Ejecuta la siguiente consulta en **SQL Editor** para verificar que únicamente tu cuenta tiene rol `admin` y que el resto de cuentas permanecen como `veterinarian`:

```sql
SELECT
  p.id,
  u.email,
  p.full_name,
  p.role,
  p.updated_at
FROM public.profiles p
JOIN auth.users u ON u.id = p.id
ORDER BY p.role ASC, u.email ASC;
```

Después de confirmar el cambio en base de datos, recarga la aplicación web (o cierra sesión y vuelve a iniciar sesión) para que el menú lateral muestre la sección **Veterinarios**.
