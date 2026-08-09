# Rabbit Delivery — Guía de integración (API pública v1)

Documento para desarrolladores externos que quieran conectar su ERP, e‑commerce o POS con Rabbit Delivery.

---

## 1. Introducción

La API pública permite:

- Cotizar el costo de un envío antes de crearlo.
- Crear pedidos de delivery.
- Consultar el estado del pedido y los datos del conductor.
- Cancelar pedidos.
- Registrar webhooks para recibir notificaciones en tiempo real.

**Base URL**

```
https://njwsgwveustscpcneitm.supabase.co/functions/v1/public-api
```

- Todas las peticiones y respuestas son JSON (`Content-Type: application/json`).
- CORS habilitado (`Access-Control-Allow-Origin: *`).
- Todos los montos están en **USD**.

---

## 2. Autenticación

Cada petición debe incluir la API key de la empresa:

```
Authorization: Bearer rbd_live_XXXXXXXXXXXXXXXX
```

También se acepta el header alternativo:

```
X-Api-Key: rbd_live_XXXXXXXXXXXXXXXX
```

**Cómo obtener la clave**: desde el panel de Rabbit en *Ajustes → Integraciones → API*, o solicitándola al administrador de la empresa. La clave se muestra completa al crearla y puede volver a revelarse desde el panel (cada revelación queda auditada).

**Requisitos previos**

| Requisito | Consecuencia si no se cumple |
|---|---|
| La empresa debe tener al menos un comercio **verificado** | `404 No verified business profile found for this company` |
| La cuenta no debe estar **congelada** | `403 Account is frozen. Contact support.` |
| Si usa `credit_center`, debe haber crédito disponible | `402 Credit limit exceeded` |

La API key identifica a la empresa: los pedidos se crean automáticamente bajo su comercio verificado (dirección de origen y ciudad).

---

## 3. Límites de uso

- Límite por defecto: **1000 peticiones por día** por API key (configurable por Rabbit).
- Al superarlo la API responde `429` con `{"error": "Rate limit exceeded. Try again tomorrow."}`.
- El contador se reinicia cada día.

Recomendación: reintentar con *backoff* exponencial ante `429` y `5xx`, siempre enviando el mismo `external_id` para no duplicar pedidos (ver Idempotencia).

---

## 4. Referencia de endpoints

### 4.1 `POST /v1/orders` — Crear pedido

**Campos requeridos**

| Campo | Tipo | Descripción |
|---|---|---|
| `delivery_address` | string | Dirección de entrega |
| `recipient_phone` | string | Teléfono del destinatario (formato `+58412...`) |
| `vehicle_type` | string | `bicycle` \| `motorcycle` \| `car` \| `van` |
| `payment_method` | string | `cash` \| `credit_center` |

**Campos opcionales**

| Campo | Tipo | Descripción |
|---|---|---|
| `recipient_name` | string | Nombre del destinatario |
| `delivery_instructions` | string | Indicaciones para el conductor |
| `pickup_address` | string | Dirección de recolección (por defecto, la del comercio) |
| `delivery_lat` / `delivery_lng` | number | Coordenadas de entrega. **Recomendado**: sin ellas la distancia se calcula como 0 y se aplica la tarifa mínima |
| `cost_center_code` | string | Código de centro de costo existente y activo |
| `external_id` | string | Identificador del pedido en tu sistema (habilita idempotencia) |
| `external_source` | string | Origen: `odoo`, `woocommerce`, `shopify`, `custom`... (por defecto `api`) |

**Petición**

```bash
curl -X POST https://njwsgwveustscpcneitm.supabase.co/functions/v1/public-api/v1/orders \
  -H "Authorization: Bearer rbd_live_TU_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "delivery_address": "Av. Libertador, Caracas",
    "delivery_lat": 10.4988,
    "delivery_lng": -66.8792,
    "recipient_name": "Juan Pérez",
    "recipient_phone": "+584121234567",
    "delivery_instructions": "Tocar timbre 2",
    "vehicle_type": "motorcycle",
    "payment_method": "credit_center",
    "external_id": "SO-0045",
    "external_source": "odoo"
  }'
```

**Respuesta `201 Created`**

```json
{
  "success": true,
  "order_id": "3f1c8a0e-...-9b2d",
  "order_number": "ORD-A1B2C3D4",
  "calculated_fare": 5.5,
  "distance_km": 4.2,
  "status": "pending",
  "tracking_url": "https://app.rabbitdelivery.app/track/3f1c8a0e-...-9b2d"
}
```

Al crear el pedido, Rabbit envía automáticamente el PIN de entrega por SMS al destinatario y notifica a los conductores disponibles.

#### Idempotencia (importante para ERPs)

Si envías `external_id` (junto con `external_source`), un reintento de la misma petición **no duplica** el pedido: la API devuelve el pedido existente con `200 OK` y la marca `idempotent_replay`.

```json
{
  "success": true,
  "idempotent_replay": true,
  "order_id": "3f1c8a0e-...-9b2d",
  "order_number": "ORD-A1B2C3D4",
  "calculated_fare": 5.5,
  "distance_km": 4.2,
  "status": "accepted",
  "tracking_url": "https://app.rabbitdelivery.app/track/3f1c8a0e-...-9b2d"
}
```

Envía siempre el mismo `external_id` al reintentar por timeout o error de red.

---

### 4.2 `GET /v1/orders` — Listar pedidos

**Parámetros de consulta**

| Parámetro | Descripción |
|---|---|
| `status` | Filtrar por estado (ver tabla de estados) |
| `limit` | Máximo 100, por defecto 20 |
| `offset` | Desplazamiento para paginación, por defecto 0 |

```bash
curl "https://njwsgwveustscpcneitm.supabase.co/functions/v1/public-api/v1/orders?status=pending&limit=20" \
  -H "Authorization: Bearer rbd_live_TU_API_KEY"
```

```json
{
  "orders": [
    {
      "id": "3f1c8a0e-...-9b2d",
      "order_number": "ORD-A1B2C3D4",
      "status": "pending",
      "created_at": "2026-01-15T10:30:00Z",
      "delivery_address": "Av. Libertador, Caracas",
      "calculated_fare": 5.5,
      "requested_vehicle": "motorcycle"
    }
  ],
  "total": 1
}
```

---

### 4.3 `GET /v1/orders/:order_number` — Consultar estado

```bash
curl https://njwsgwveustscpcneitm.supabase.co/functions/v1/public-api/v1/orders/ORD-A1B2C3D4 \
  -H "Authorization: Bearer rbd_live_TU_API_KEY"
```

```json
{
  "order_number": "ORD-A1B2C3D4",
  "status": "in_transit",
  "driver_name": "Carlos Rodríguez",
  "driver_phone": "+584141234567",
  "accepted_at": "2026-01-15T10:35:00Z",
  "picked_up_at": "2026-01-15T10:48:00Z",
  "delivered_at": null,
  "final_fare": 5.5,
  "external_id": "SO-0045",
  "external_source": "odoo"
}
```

`driver_name` y `driver_phone` son `null` mientras no haya conductor asignado. `final_fare` devuelve la tarifa final si el pedido ya se entregó; en caso contrario, la tarifa calculada.

---

### 4.4 `POST /v1/orders/:order_number/cancel` — Cancelar pedido

```bash
curl -X POST https://njwsgwveustscpcneitm.supabase.co/functions/v1/public-api/v1/orders/ORD-A1B2C3D4/cancel \
  -H "Authorization: Bearer rbd_live_TU_API_KEY"
```

```json
{ "success": true, "order_number": "ORD-A1B2C3D4", "status": "cancelled" }
```

No se puede cancelar un pedido en estado `delivered`, `cancelled` o `failed` (respuesta `400`).

---

### 4.5 `GET /v1/quote` — Cotizar tarifa

**Parámetros**

| Parámetro | Requerido | Descripción |
|---|---|---|
| `vehicle_type` | Sí | `bicycle` \| `motorcycle` \| `car` \| `van` |
| `delivery_lat` | Recomendado | Latitud del destino |
| `delivery_lng` | Recomendado | Longitud del destino |

```bash
curl "https://njwsgwveustscpcneitm.supabase.co/functions/v1/public-api/v1/quote?vehicle_type=motorcycle&delivery_lat=10.4988&delivery_lng=-66.8792" \
  -H "Authorization: Bearer rbd_live_TU_API_KEY"
```

```json
{ "distance_km": 4.2, "calculated_fare": 5.5, "vehicle_type": "motorcycle", "currency": "USD" }
```

Sin coordenadas, `distance_km` es `0` y se devuelve la tarifa mínima de la ciudad.

---

### 4.6 Webhooks — gestión

**Listar**

```bash
curl https://njwsgwveustscpcneitm.supabase.co/functions/v1/public-api/v1/webhooks \
  -H "Authorization: Bearer rbd_live_TU_API_KEY"
```

```json
{
  "webhooks": [
    {
      "id": "b7a1...",
      "url": "https://mi-erp.com/rabbit/webhook",
      "events": ["order.accepted", "order.delivered"],
      "source": "odoo",
      "is_active": true,
      "last_fired_at": "2026-01-15T10:48:00Z",
      "failure_count": 0,
      "created_at": "2026-01-10T08:00:00Z"
    }
  ]
}
```

**Registrar** (`url`, `events[]` y `secret` son requeridos)

```bash
curl -X POST https://njwsgwveustscpcneitm.supabase.co/functions/v1/public-api/v1/webhooks \
  -H "Authorization: Bearer rbd_live_TU_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://mi-erp.com/rabbit/webhook",
    "events": ["order.accepted", "order.delivered", "order.cancelled"],
    "secret": "un_secreto_largo_y_aleatorio",
    "source": "custom"
  }'
```

```json
{
  "success": true,
  "webhook": { "id": "b7a1...", "url": "https://mi-erp.com/rabbit/webhook", "events": ["order.accepted","order.delivered","order.cancelled"], "is_active": true }
}
```

**Eliminar**

```bash
curl -X DELETE https://njwsgwveustscpcneitm.supabase.co/functions/v1/public-api/v1/webhooks/b7a1... \
  -H "Authorization: Bearer rbd_live_TU_API_KEY"
```

---

## 5. Valores válidos

### Tipos de vehículo

| Valor | Descripción |
|---|---|
| `bicycle` | Bicicleta — envíos ligeros y cortos |
| `motorcycle` | Moto — el más común |
| `car` | Automóvil |
| `van` | Camioneta / carga voluminosa |

### Métodos de pago

| Valor | Comportamiento |
|---|---|
| `credit_center` | Se carga a la línea de crédito de la empresa. El pedido se autoriza de inmediato (sujeto al límite de crédito disponible). |
| `cash` | Pago por transferencia/pago móvil. Se generan los datos de pago y el monto en bolívares; el pedido queda pendiente hasta que Rabbit valide el pago. |

### Estados del pedido (ciclo de vida)

| Estado | Significado |
|---|---|
| `pending_payment` | Esperando validación del pago (solo `cash`) |
| `pending` | Publicado, esperando que un conductor lo acepte |
| `accepted` | Un conductor aceptó el pedido y va al origen |
| `pickup` | El conductor llegó al origen |
| `in_transit` | Paquete recogido, en camino al destino |
| `delivered` | Entregado y confirmado con PIN |
| `cancelled` | Cancelado |
| `failed` | Entrega fallida |

---

## 6. Webhooks — recepción y verificación

Rabbit envía un `POST` con cuerpo JSON a la URL registrada cuando ocurre un evento suscrito.

### Eventos disponibles

| Evento | Cuándo se dispara |
|---|---|
| `order.created` | Pedido creado |
| `order.accepted` | Un conductor acepta el pedido |
| `order.pickup` | El conductor llega al origen / recoge el paquete |
| `order.in_transit` | En camino al destino |
| `order.delivered` | Entrega confirmada con PIN |
| `order.cancelled` | Pedido cancelado |

### Firma

Cada petición incluye el header:

```
X-Rabbit-Signature: sha256=<hmac_hex>
```

Es el HMAC‑SHA256 del **cuerpo crudo** de la petición usando el `secret` que registraste. Verifícalo siempre antes de procesar.

**Node.js (Express)**

```js
const crypto = require('crypto');

app.post('/rabbit/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  const expected = 'sha256=' + crypto
    .createHmac('sha256', process.env.RABBIT_WEBHOOK_SECRET)
    .update(req.body)           // Buffer crudo, sin parsear
    .digest('hex');

  const received = req.header('X-Rabbit-Signature') || '';
  const ok = received.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(received), Buffer.from(expected));

  if (!ok) return res.status(401).send('invalid signature');

  const event = JSON.parse(req.body.toString());
  // procesar event...
  res.sendStatus(200);
});
```

**PHP**

```php
$raw      = file_get_contents('php://input');
$expected = 'sha256=' . hash_hmac('sha256', $raw, getenv('RABBIT_WEBHOOK_SECRET'));
$received = $_SERVER['HTTP_X_RABBIT_SIGNATURE'] ?? '';

if (!hash_equals($expected, $received)) {
    http_response_code(401);
    exit('invalid signature');
}

$event = json_decode($raw, true);
// procesar $event...
http_response_code(200);
```

### Buenas prácticas

- Responde `2xx` en menos de 10 segundos; procesa en segundo plano si es necesario.
- Los envíos fallidos se reintentan automáticamente e incrementan `failure_count`; tras fallos repetidos el webhook puede desactivarse.
- Trata los eventos como potencialmente duplicados: usa `order_id` u `order_number` para deduplicar.

---

## 7. Códigos de error

Todos los errores devuelven `{ "error": "mensaje descriptivo" }`.

| Código | Significado | Causa típica |
|---|---|---|
| `400` | Bad Request | Faltan campos requeridos o valores inválidos |
| `401` | Unauthorized | API key faltante, inválida, desactivada o expirada |
| `402` | Payment Required | Límite de crédito excedido (incluye `available`) |
| `403` | Forbidden | Cuenta congelada o pedido de otra empresa |
| `404` | Not Found | Pedido, centro de costo, tarifa o comercio verificado inexistente |
| `429` | Too Many Requests | Límite diario de la API key superado |
| `500` | Server Error | Error interno — contacta a soporte |

---

## 8. Ejemplos de extremo a extremo

Flujo recomendado: **cotizar → crear → consultar**.

### Python

```python
import requests

BASE = "https://njwsgwveustscpcneitm.supabase.co/functions/v1/public-api"
H = {"Authorization": "Bearer rbd_live_TU_API_KEY"}

# 1. Cotizar
quote = requests.get(f"{BASE}/v1/quote", headers=H, params={
    "vehicle_type": "motorcycle",
    "delivery_lat": 10.4988,
    "delivery_lng": -66.8792,
}).json()
print("Tarifa estimada:", quote["calculated_fare"])

# 2. Crear pedido (idempotente por external_id)
order = requests.post(f"{BASE}/v1/orders", headers=H, json={
    "delivery_address": "Av. Libertador, Caracas",
    "delivery_lat": 10.4988,
    "delivery_lng": -66.8792,
    "recipient_name": "Juan Pérez",
    "recipient_phone": "+584121234567",
    "vehicle_type": "motorcycle",
    "payment_method": "credit_center",
    "external_id": "SO-0045",
    "external_source": "custom",
}, timeout=20).json()
print("Pedido:", order["order_number"], order["tracking_url"])

# 3. Consultar estado
status = requests.get(f"{BASE}/v1/orders/{order['order_number']}", headers=H).json()
print("Estado:", status["status"])
```

### Node.js

```js
const BASE = 'https://njwsgwveustscpcneitm.supabase.co/functions/v1/public-api';
const H = {
  Authorization: 'Bearer rbd_live_TU_API_KEY',
  'Content-Type': 'application/json',
};

const quote = await (await fetch(
  `${BASE}/v1/quote?vehicle_type=motorcycle&delivery_lat=10.4988&delivery_lng=-66.8792`,
  { headers: H },
)).json();

const order = await (await fetch(`${BASE}/v1/orders`, {
  method: 'POST',
  headers: H,
  body: JSON.stringify({
    delivery_address: 'Av. Libertador, Caracas',
    delivery_lat: 10.4988,
    delivery_lng: -66.8792,
    recipient_phone: '+584121234567',
    vehicle_type: 'motorcycle',
    payment_method: 'credit_center',
    external_id: 'SO-0045',
    external_source: 'custom',
  }),
})).json();

const status = await (await fetch(`${BASE}/v1/orders/${order.order_number}`, { headers: H })).json();
console.log(quote.calculated_fare, order.order_number, status.status);
```

### PHP

```php
$base = 'https://njwsgwveustscpcneitm.supabase.co/functions/v1/public-api';
$headers = [
    'Authorization: Bearer rbd_live_TU_API_KEY',
    'Content-Type: application/json',
];

function rabbit_request(string $url, array $headers, string $method = 'GET', ?array $body = null): array {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST  => $method,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => $headers,
        CURLOPT_TIMEOUT        => 20,
    ]);
    if ($body !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
    }
    $res = curl_exec($ch);
    curl_close($ch);
    return json_decode($res, true) ?: [];
}

$quote = rabbit_request("$base/v1/quote?vehicle_type=motorcycle&delivery_lat=10.4988&delivery_lng=-66.8792", $headers);

$order = rabbit_request("$base/v1/orders", $headers, 'POST', [
    'delivery_address' => 'Av. Libertador, Caracas',
    'delivery_lat'     => 10.4988,
    'delivery_lng'     => -66.8792,
    'recipient_phone'  => '+584121234567',
    'vehicle_type'     => 'motorcycle',
    'payment_method'   => 'credit_center',
    'external_id'      => 'SO-0045',
    'external_source'  => 'custom',
]);

$status = rabbit_request("$base/v1/orders/{$order['order_number']}", $headers);
```

---

## 9. Checklist de puesta en marcha

1. La empresa está **verificada** en Rabbit y tiene al menos un comercio con dirección y coordenadas.
2. Se generó la **API key** (`rbd_live_...`) y se guardó como variable de entorno (nunca en el código fuente ni en el frontend).
3. Probaste `GET /v1/quote` correctamente (respuesta `200`).
4. Creaste un pedido de prueba con `external_id` y verificaste `tracking_url`.
5. Repetiste la misma petición y confirmaste `idempotent_replay: true` (sin duplicados).
6. Registraste el **webhook** con un `secret` fuerte y validas la firma `X-Rabbit-Signature`.
7. Manejas los códigos `401`, `402`, `403` y `429` con mensajes claros para el usuario final.
8. Registras `order_id` y `order_number` en tu sistema para conciliación.

---

¿Dudas o problemas de integración? Contacta al equipo de Rabbit Delivery con tu `order_number` y el timestamp de la petición: todas las llamadas a la API quedan registradas y se pueden auditar.
