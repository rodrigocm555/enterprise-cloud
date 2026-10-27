# SalesIA Demo

Demo frontend de gestión comercial en español de Perú, PEN y hora de Lima.
Los datos y la sesión simulada se guardan en localStorage del navegador.

## Ejecutar
Node 22.16.0 y npm: `npm ci`, luego `npm run dev`.
Compilar: `npm run build`; revisar compilación: `npm run preview`.
Controles: `npm run lint`, `npm test` y `npm run typecheck`.
Acceso demo: `admin@salesia.demo` / `Demo1234`.

## Estructura
`src/app/`: navegación, rutas, sesión y tema.
`src/compartido/`: UI, utilidades e importación/exportación.
`src/nucleo/`: almacenamiento, transacciones, semillas y datos demo.
`src/modulos/`: Inicio, Mantenimiento, Compras, Inventario, Ventas y Reportes.
Cada módulo publica sus servicios mediante `index.ts`.

Los campos de catálogos se cambian en `src/modulos/mantenimiento/definiciones.ts`.
Módulos, rutas, iconos y vistas se configuran en `src/app/navigation.ts`.
