# SalesIA Demo — resumen de traspaso

## Estado
- Bloques 0 a 4 implementados; Bloque 4 cerrado. Detenerse aquí.
- Aplicación exclusivamente frontend y localStorage; sin backend ni datos remotos.
- Se consultó SalesIA original en solo lectura: modelos, servicio y reglas de reportes.
- De .referencia/flujos-guia.md se leyeron solo /cotizacion y /reportes; sin capturas.
- Validación visual manual pendiente; no se automatizó el navegador.

## Stack y ejecución
- React 19, TypeScript estricto, Vite/npm, Tailwind y Radix/shadcn.
- TanStack Query/Table, RHF/Zod, decimal.js y ECharts modular.
- CSV con PapaParse; Excel .xlsx con SheetJS/xlsx, importado bajo demanda.
- ExcelJS fue reemplazado para reducir el chunk de Excel; package-lock actualizado.
- Node fijado en .node-version: 22.16.0.
- Scripts: dev, build, preview, lint, test y typecheck.
- build incluye la comprobación estricta de TypeScript; no se repitió por separado.
- Tema bosque/grafito, es-PE, PEN y hora de Lima.

## Arquitectura conservada
- src/app: navegación, rutas, proveedores, sesión y tema.
- src/compartido: UI, utilidades y lector/exportador único.
- src/nucleo: almacenamiento, transacciones, eventos, semillas y generador demo.
- Seis módulos: inicio, mantenimiento, compras, inventario, ventas y reportes.
- Cruces entre módulos exclusivamente por index.ts; ESLint restringe sus internos.
- Los index.ts exponen cargadores de páginas para conservar la división diferida.
- navigation.ts sigue siendo la configuración de módulos, rutas, iconos y vistas.
- Sidebar plano con OPERACIONES, ANÁLISIS y ADMINISTRACIÓN.
- Queries con claves por módulo y colección; invalidación local y entre pestañas.
- Importes, precios y cantidades calculados con Decimal y persistidos como texto.
- Fechas documentales guardadas en UTC, correspondientes al día de Lima.
- Transacciones locales con bloqueo, escrituras preparadas y rollback ante error.
- Inventario conserva la exclusividad de escritura de existencias.

## Maestros y operación existente
- Trece catálogos configurados en mantenimiento/definiciones.ts.
- Maestros desactivables; CLIENTES VARIOS permanece protegido.
- No se precargan clientes comerciales, proveedores ni productos al iniciar.
- SelectorModal para relaciones y maestros; selección con búsqueda y paginación.
- Selectores operativos conservan Crear nuevo mediante Mantenimiento.
- Los filtros de almacén de listas también usan selector modal.
- OC con recepción parcial/total y reversión al anular con motivo.
- OV con confirmación sin reserva; emisión con validación y salida de stock.
- Factura requiere RUC; CLIENTES VARIOS solo boleta al contado.
- Crédito, cobros parciales/totales y anulaciones conservan las reglas anteriores.
- Inicio conserva indicadores, cartera, críticos y gráfico de seis meses.

## Parte A — Cotizaciones
- Submódulo ventas/cotizaciones con tipos, repositorio, servicio, páginas y componentes.
- Primera pestaña de Ventas; colección salesia:ventas:cotizaciones.
- Numeración COT-000001 y contador transaccional independiente.
- Formulario amplio con cliente, pago, productos, cantidades y precios editables.
- Vigencia inicial de 15 días; rango admitido de 1 a 3650 días enteros.
- Descuento global, observaciones, base, IGV y total con Decimal.
- Borrador editable; Enviar y Aceptó requieren confirmación en la interfaz.
- No aceptó devuelve ENVIADA o ACEPTADA a BORRADOR vigente.
- VENCIDA se calcula por fecha; no permite aceptar ni generar una orden.
- ACEPTADA genera una única OV CONFIRMADA y queda PROCESADA con vínculo.
- Creación de OV y vínculo comparten la misma transacción local.
- crearOrdenVenta acepta una transacción existente, sin importar cotizaciones.
- Cotizar y generar OV no mueven stock; confirmar OV sí exige disponibilidad.
- Lectura en modal por número en ruta; anulación con motivo antes de procesar.
- Lista con contadores, búsqueda, filtro por fecha/estado, orden y paginación.

## Parte B — Reportes
- Catálogo interno de seis reportes; sin submenús del sidebar.
- Ventas por período: comprobantes emitidos, base neta, IGV y total.
- Ventas por cliente: cantidad, total, ticket ponderado y última compra.
- Ventas por producto: unidades, base, costo histórico de salida y margen.
- Cuentas por cobrar: saldo actual y tramos por vencer, 1-30, 31-60, 61-90, >90.
- Stock valorizado: cantidades, costo promedio y valor acumulados al corte.
- Compras por proveedor: órdenes PEN, importes y porcentaje de unidades recibidas.
- Solo se leen consultas públicas existentes de Ventas, Compras e Inventario.
- No fue necesario agregar consultas de datos: las públicas ya cubrían las fuentes.
- Filtros de rango, almacén y tercero/producto pertinente mediante SelectorModal.
- Indicadores, tabla ordenable/paginada y totales sobre todas las filas filtradas.
- CSV/Excel incluyen todas las filas filtradas y una fila de totales.
- Gráfico diferido con hasta diez agrupaciones; estados de carga, error y vacío.
- Impresión del navegador incluye todas las filas, filtros visibles y totales.

## Parte C — Datos de ejemplo
- Mantenimiento > Empresa incluye Demo: 50, 150 o 300 ventas y Restablecer demo.
- Carga explícita, semilla 42026 y fecha base del día de Lima.
- Plan comercial separado y determinista; IDs y marcas de creación siguen siendo únicos.
- Genera 20 clientes, 3 proveedores, 24 productos, 4 categorías y 4 marcas.
- DNI ficticios de ocho dígitos y RUC ficticios con prefijo/verificador válidos.
- Cuatro OC recibidas: tres de abastecimiento histórico y una reposición del mes.
- Ventas distribuidas hasta 150 días atrás; emisión y cobro por servicios públicos.
- Incluye contado pagado, crédito parcial/pagado y saldos históricos vencidos.
- Compras suficientes antes de vender; quedan 12 unidades por producto al terminar.
- Se cede el hilo entre operaciones y se muestra avance sin bloquear la interfaz.
- Aviso desde 3.5 MiB estimados y parada preventiva por encima de 4.4 MiB.
- Errores de cuota muestran un mensaje local; operaciones anteriores se conservan.
- Restablecer espera al generador y borra datos comerciales, documentos y cotizaciones.

## Parte D — Pulido y preparación
- React.lazy/Suspense por ruta y cargadores públicos; Excel/ECharts en chunks propios.
- Build: Excel 424.46 kB, ECharts 485.23 kB; sin avisos de chunks grandes.
- 404 con tema, error de rutas y Error Boundary global con recuperación.
- Título de pestaña por módulo y favicon SVG propio.
- Sidebar inicialmente colapsado en tablet; tablas con scroll y modales limitados al viewport.
- Eliminados componentes provisionales sin referencias y sus contadores muertos.
- README.md breve; render.yaml estático con rewrite SPA y publish dist.
- No se ejecutó ningún despliegue.

## Supuestos
- Precios/costos sin IGV; descuento proporcional antes del impuesto, igual a bloques previos.
- Vigencia incluye el día de vencimiento; se considera vencida a partir del día siguiente.
- Enviar solo cambia el estado local; no existe correo ni entrega externa.
- OV generada usa fecha actual y recalcula vencimiento según días de la forma de pago.
- Cotización procesada se gestiona comercialmente desde la OV; no admite anulación posterior.
- Reportes inician con el mes actual; stock usa Hasta como corte e ignora Desde para el saldo inicial.
- Cartera filtra emisiones del período, pero saldo y antigüedad son actuales, no históricos.
- Vencimiento de hoy pertenece a Por vencer; compras USD no se suman sin tipo de cambio.
- Demo exige maestros comerciales/documentos vacíos; no mezcla ni borra datos existentes al cargar.

## Verificación y pendientes
- npm test: 46/46 aprobadas, 13 archivos, 14.28 s; una ejecución.
- Incluye carga de 300 ventas, stock no negativo, seis reportes y reset; integración: 8.43 s.
- Repetición de carga después de reset conserva fechas, cantidades, precios y totales.
- Cubiertas transiciones/vencimiento de cotización, OV sin movimiento y facturación posterior.
- Cubiertos tramos, totales, márgenes, filtros, anulados, corte/reversas y lectura/escritura Excel.
- npm run lint: aprobado sin errores ni warnings; una ejecución.
- npm run build: aprobado, TypeScript incluido, sin warnings de tamaño; una ejecución.
- Pendiente comprobar visualmente tablet, navegación, impresión y descargas en navegador real.
- npm informó 7 vulnerabilidades de dependencias al instalar; no se aplicaron cambios forzados.
- Persistencia no incluye recuperación tras cierre abrupto durante un commit, como antes.
- Sin modificaciones al original, git, delegación, scripts temporales ni automatización de navegador.
