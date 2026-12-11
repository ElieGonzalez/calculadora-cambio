# Base de producto: Calculadora ARS → USDT → bolívares

## 1. Objetivo

Crear una aplicación sencilla para calcular cuánto dinero se necesita para convertir pesos argentinos (ARS) en USDT y luego vender esos USDT por bolívares venezolanos (VES/Bs.), o para saber cuánto se recibiría a partir de un presupuesto en pesos.

La app debe evitar que el usuario tenga que hacer cuentas manuales. El usuario ingresa las cotizaciones y el monto que conoce; la aplicación calcula automáticamente el resto.

## 2. Cotizaciones editables

Mostrar arriba de la calculadora dos campos que el usuario pueda editar:

1. **Compra de USDT en Argentina (ARS por USDT)**. Ejemplo inicial: `1608,75`.
2. **Venta de USDT en Venezuela (Bs. por USDT)**. Ejemplo inicial: `1005,851`.

Las cotizaciones son ejemplos editables, no precios en tiempo real. La app no debe afirmar que están actualizadas automáticamente.

## 3. Modos de cálculo

La pantalla principal tendrá tres modos, seleccionables mediante pestañas o botones.

### Modo A: Quiero que lleguen X dólares/USDT

Entrada:
- **Monto que quiero enviar (USD/USDT)**. Ejemplo: `60`.

Supuesto: para esta calculadora, 1 USD equivale a 1 USDT. Debe indicarse que es una equivalencia de cálculo y no una garantía de conversión sin costos.

Resultados:
- **USDT que necesito vender:** igual al monto ingresado.
- **Bolívares estimados que recibirá el destinatario:** monto USDT × cotización de venta (Bs./USDT).
- **Pesos argentinos necesarios para comprar esos USDT:** monto USDT × cotización de compra (ARS/USDT).

### Modo B: Tengo X pesos argentinos

Entrada:
- **Presupuesto en pesos argentinos (ARS)**. Ejemplo: `110000`.

Resultados:
- **USDT que puedo comprar:** presupuesto ARS ÷ cotización de compra (ARS/USDT).
- **Bolívares estimados que recibiré:** USDT calculados × cotización de venta (Bs./USDT).

### Modo C: Necesito que lleguen X bolívares

Entrada:
- **Meta de bolívares a recibir (Bs.)**. Ejemplo: `65.269,32`.

Resultados:
- **USDT necesarios:** meta de bolívares ÷ cotización de venta (Bs./USDT).
- **Pesos argentinos necesarios:** USDT necesarios × cotización de compra (ARS/USDT).

## 4. Redondeo y compra de USDT enteros

- Mantener la precisión completa durante los cálculos y redondear solo para mostrar los resultados.
- Mostrar ARS y bolívares con 2 decimales.
- Mostrar USDT con hasta 4 o 6 decimales, según el espacio disponible.
- Incorporar una opción: **“Redondear USDT hacia arriba al entero siguiente”**.
- Si la opción está activa, mostrar tanto el resultado exacto como el resultado redondeado, junto al costo adicional y los bolívares estimados que sobrarían.
- No redondear hacia abajo cuando el objetivo es alcanzar una cantidad mínima, porque podría faltar dinero.

## 5. Hoja de ruta por fases

### Fase 1 — Calculadora personal (MVP actual)
- Tres modos de cálculo.
- Cotizaciones editables con ejemplos iniciales.
- Resultados automáticos en tiempo real.
- Redondeo opcional hacia arriba a USDT enteros.
- Botón Limpiar sin modificar cotizaciones.
- Validaciones claras y formato local argentino (`es-AR`).

### Fase 2 — Costos y comisiones (próxima fase)
- Comisiones configurables por etapa (transferencia AR, compra USDT, red, venta USDT, transferencia VE, recepción cliente, otros costos).
- Moneda de cada cargo (ARS, USDT, Bs.) y tipo (fijo, porcentaje o ambos).
- Regla de aplicación (se suma al costo, se descuenta del monto convirtiendo a bruto `neto / (1 - c)`, o se cobra por separado).
- Desglose auditable sin comisiones vs. con comisiones.

### Fase 3 — Cotización comercial / Modo emprendimiento (próxima fase)
- Modo “Cotizar a un cliente” (por objetivo de Bs. netos o monto fijo en ARS del cliente).
- Ganancia fija en ARS, recargo sobre costo (markup), margen sobre precio final o comisión explícita.
- Indicadores de rentabilidad (rentable / sin ganancia / pérdida estimada) y colchón de seguridad opcional.
- Historial local opcional de cotizaciones.

