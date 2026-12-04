# Contexto del Proyecto — Grupo Apolo

> **Nota:** Este archivo es documentación interna de referencia para desarrolladores. Para instalar y ejecutar el proyecto desde cero, consulta únicamente [README.md](../README.md).

Este documento centraliza el alcance, las especificaciones técnicas, las historias de usuario y las restricciones del **Sistema de Gestión Clínica y Control Epidemiológico Veterinario Apolo** para mantener coherencia en todas las etapas de desarrollo.

---

## 1. Objetivo General

Crear un sistema web básico, claro y mantenible para centralizar el registro de tutores, mascotas, citas, consultas clínicas e información de vacunación de una clínica veterinaria.

---

## 2. Stack Tecnológico Obligatorio

- **Frontend:** React + Vite + TypeScript
- **Base de datos y autenticación:** Supabase (PostgreSQL + Supabase Auth)
- **Iconos:** Lucide React
- **Estilos:** CSS tradicional (sin Tailwind CSS)
- **Navegación:** React Router

### Restricciones de Arquitectura
- **No** incorporar Redux ni gestores de estado complejos.
- **No** incorporar frameworks visuales adicionales (MUI, Bootstrap, Chakra, etc.).
- **No** incorporar librerías de gráficos.
- **No** implementar microservicios ni arquitecturas complejas.
- Mantener el código sencillo, organizado y fácil de explicar académicamente.

---

## 3. Alcance del MVP (Sprint 2)

El MVP comprende **exclusivamente** las historias **HU-01, HU-02, HU-03, HU-04 y HU-05** del Sprint 2:

| ID | Historia de Usuario | Campos / Alcance Funcional | Estado Documental Actual |
| :--- | :--- | :--- | :--- |
| **HU-01** | Registro de clientes (tutores) | Nombre, documento, teléfono y correo. | Completa |
| **HU-02** | Registro de mascotas | Nombre, especie, raza, edad y sexo, vinculadas a un cliente. | Completa |
| **HU-03** | Agendamiento de citas veterinarias | Cliente, mascota, veterinario, fecha, hora y motivo. | Completa |
| **HU-04** | Historial clínico | Síntomas, diagnóstico, tratamiento, observaciones, peso y alergias. | En proceso |
| **HU-05** | Vacunación | Vacuna, lote u observación, fecha de aplicación y próxima dosis. | Pendiente |

> **Nota sobre el estado documental:** Los estados indicados en la tabla corresponden al estado documental actual del Sprint 2. No deben modificarse ni darse por verificados únicamente por implementar código sin su respectiva validación.

### Exclusiones Explícitas (Sprint 3 y otros)
El **Sprint 3 queda completamente excluido** del MVP. No se deben implementar ni crear módulos de demostración para:
- Alertas automáticas
- Grooming / estética
- Inventario
- Dashboard administrativo / reportes con gráficos
- Facturación
- Funcionalidades adicionales fuera de HU-01 a HU-05

---

## 4. Lineamientos de Diseño e Interfaz

- **Idioma:** Toda la interfaz de usuario debe estar en **español**.
- **Estilo visual:** Minimalista, profesional y responsive.
- **Paleta:**
  - Fondo blanco o gris muy claro
  - Texto gris oscuro
  - Verde suave como color de acento
  - Bordes finos y sombras discretas
  - Buena separación entre elementos
- **Estructura base:** Sidebar lateral de navegación, encabezado superior y área principal de contenido con formularios limpios.

---

## 5. Reglas de Seguridad y Datos

- **No inventar** el nombre, dirección ni datos de una veterinaria real.
- **No utilizar** información personal real. Todo dato de demostración deberá ser estrictamente ficticio e identificado como tal.
- **No exponer** claves privadas ni credenciales de Supabase en el código fuente o repositorio. Usar variables de entorno (`VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`) y mantener `.env` y `.env.local` excluidos en `.gitignore`.
- **Autorización por roles:** Los usuarios autenticados mediante Supabase Auth se vinculan a `public.profiles` con rol `admin` o `veterinarian` (predeterminado `veterinarian`). Las políticas RLS protegen las tablas operativas y reservan la gestión del catálogo `public.veterinarians` únicamente para `admin`.
