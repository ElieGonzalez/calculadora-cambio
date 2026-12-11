# Guía rápida de uso — Calculadora ARS · USDT · Bolívares

- **App en producción:** https://calcucambio.vercel.app
- **Ambiente Staging (pre-producción):** https://calcucambio-stag.vercel.app
- **Ambiente QA (pruebas):** https://calcucambio-qa.vercel.app

## ¿Para qué sirve?

Calcula al instante cuánto necesitás en **pesos argentinos (ARS)** para comprar **USDT** y pasarlos a **bolívares (Bs.)**, o cuánto recibirías con un presupuesto en pesos, sin hacer cuentas a mano.

## Cómo usarla (en 3 pasos)

1. **Cargá tus cotizaciones arriba:**
   - **Compra USDT (Argentina):** a cuánto comprás 1 USDT en pesos (ARS).
   - **Venta USDT (Venezuela):** a cuánto vendés 1 USDT en bolívares (Bs.).
   - *Nota:* los valores que aparecen al abrir son solo de ejemplo (no son precios en tiempo real). Los que cargues quedan guardados en tu navegador para la próxima vez, y podés volver al ejemplo tocando **Restaurar ejemplo**.

2. **Elegí cómo querés calcular:**
   - **Enviar USD/USDT:** ponés cuántos dólares/USDT querés enviar y te dice cuántos pesos necesitás y cuántos bolívares llegan *(toma `1 USD = 1 USDT` como referencia de cálculo)*.
   - **Desde pesos:** ponés cuántos pesos tenés y te calcula cuántos USDT podés comprar y cuántos bolívares recibirías.
   - **Llegar a Bs.:** ponés la cantidad exacta de bolívares que querés que lleguen y te calcula cuántos USDT y pesos necesitás.

3. **Opcional — Redondear USDT hacia arriba:**
   - Si donde comprás solo te dejan operar **USDT enteros**, activá el interruptor **Redondear USDT hacia arriba al entero siguiente**.
   - Te muestra el cálculo exacto, el redondeado, cuánto más cuesta en pesos y cuántos bolívares extra sobran.
   - Podés escribir decimales con **coma o punto**, y el botón **Limpiar** borra solo el monto sin tocar tus cotizaciones.

## Instalarla en el celular como app

- **Android (Chrome):** abrí el link → menú `⋮` → **Agregar a la pantalla principal** / **Instalar aplicación**.
- **iPhone (Safari):** abrí el link → botón **Compartir** → **Agregar a inicio**.

## Checklist rápido para testers

Si estás probando la app y querés dar feedback, esto es lo más útil para chequear:

1. **Persistencia de cotizaciones:** cambiá las cotizaciones, cerrá la pestaña y volvé a abrirla para confirmar que quedaron guardadas.
2. **Los 3 modos y decimales:** probá ingresar montos con coma y con punto (ej. `60`, `110000`, `65.269,32`).
3. **Redondeo a USDT enteros:** activá y desactivá el interruptor en *Llegar a Bs.* y confirmá que se entiende cuánto extra cuesta en pesos y cuántos bolívares sobran.
4. **Entradas inválidas:** probá escribir `0`, letras o dejar vacío para verificar que avise de forma clara y no se rompa nada.
5. **Comodidad en el celular:** revisá si el teclado numérico resulta cómodo, si algo queda cortado o pequeño, y si falta algún dato que te gustaría ver.
