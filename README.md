# INFLORA · Pedidos

Tablero de pedidos de flores (estilo pantalla de cocina). Vite + React + TypeScript + Tailwind v4.

```bash
npm install
npm run dev      # http://localhost:5173 (datos mock, guardados en localStorage)
npm run build
```

Deploy en Vercel: importar la carpeta, build `npm run build`, output `dist` (`vercel.json` ya incluye el rewrite SPA).

## Acceso

Con `VITE_USE_MOCKS=false` y `VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY`, la app pide usuario y contraseña.
El rol lo decide el backend (`GET /me`): admin y manager ven el tablero; florista y conductor ven su pantalla de registro.
Sin esas variables el tablero abre directo. En modo demo el usuario es el nombre del rol (`admin`, `manager`, `florista`, `conductor`) con cualquier contraseña.

## Datos mock → Shopify

Todo el acceso a datos pasa por `src/api/ordersApi.ts`. Con `VITE_USE_MOCKS=true` (por defecto) usa `mockAdapter`;
con `VITE_USE_MOCKS=false` usa `httpAdapter` contra `VITE_API_URL` (backend Python).

El tipo `Order` (`src/types/order.ts`) imita la Order de Shopify Admin. La fecha, franja y mensaje de tarjeta
se leen de `note_attributes` (`DATE`, `SLOT`, `Mensaje de tarjeta`; si falta `DATE`, la fecha sale del tag `Entrega: YYYY-MM-DD`; sin ninguno no hay fecha; ver `src/lib/delivery.ts`).
El estado del tablero (`board`) no existe en Shopify: el backend lo guarda en su propia BD (o tags/metafields).

### Contrato del backend (pendiente)

| Método | Ruta | Cuerpo | Respuesta |
|---|---|---|---|
| GET | `/orders` | – | `Order[]` |
| PATCH | `/orders/:id` | `{ board?, shipping_address?, note_attributes?, note?, tags? }` | `Order` |

Webhooks de Shopify (`orders/create`, `orders/updated`) → backend los mapea a este formato. El front hace polling cada 20 s.
Recuerda habilitar CORS para el dominio de Vercel en el backend.

> **La app nunca escribe en Shopify.** Las ediciones (dirección, nota, fecha, ruta) se guardan en el backend como
> *overrides* locales y se reaplican encima de los datos de Shopify en cada sincronización.
