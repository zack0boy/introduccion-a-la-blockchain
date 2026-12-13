# Ficha Clínica Digital en Blockchain

Laboratorio académico (Introducción a Blockchain, Evaluación N° 3). Contrato inteligente en Solidity que representa una ficha clínica simplificada. Cada paciente, identificado por su dirección Ethereum, puede crear, consultar y modificar su propia ficha.

> **Solo datos ficticios.** Todo lo almacenado on-chain es legible por cualquiera; `private` y las restricciones de funciones no dan confidencialidad. No ingreses datos personales ni clínicos reales. Todo corre en Hardhat local, sin ETH real.

## Contrato `FichaClinica`

| Función | Descripción |
|---|---|
| `crearFicha(condiciones, tratamiento)` | Crea la ficha de quien llama. Una sola por dirección; un segundo intento revierte con `Ficha ya existe`. Emite `FichaCreada`. |
| `obtenerMiFicha()` | Devuelve `(existe, condiciones, tratamiento, creadaEn, actualizadaEn)` de la dirección llamadora. Si no hay ficha **no revierte**: devuelve `existe=false`, strings vacíos y timestamps 0. |
| `modificarFicha(condiciones, tratamiento)` | Modifica la ficha de quien llama. Si no existe revierte con `Ficha inexistente`. Emite `FichaActualizada(paciente, actualizadaEn)`. |

La ficha se identifica siempre con `msg.sender`, por lo que nadie puede modificar la ficha de otra cuenta.

## Requisitos

- Node.js 24.19.0 (>=24.19.0 <25) y npm 11.17.0 (>=11.17.0 <12).
- Con nvm: `nvm install 24.19.0 && nvm use 24.19.0 && npm install -g npm@11.17.0`
- En Windows usa `npm.cmd` y `npx.cmd` en lugar de `npm` y `npx`.

## Uso

### 1. Instalar dependencias (reproducible con el lockfile)

```bash
npm ci
```

Si npm avisa de scripts pendientes (esbuild): `npm approve-scripts esbuild && npm rebuild esbuild`.

### 2. Compilar y revisar tipos

```bash
npx hardhat compile
npx tsc --noEmit
```

### 3. Ejecutar las pruebas (8 pruebas)

```bash
npx hardhat test
```

Cubren: creación, consulta, modificación, rechazo de duplicados, modificación de ficha inexistente, independencia entre dos cuentas y emisión de eventos.

### 4. Nodo local, despliegue y demostración

**Terminal A**: dejar abierta.

```bash
npx hardhat node
```

**Terminal B**:

```bash
cp .env.example .env
npm run deploy:local
```

Copia la dirección impresa en `.env`:

```
FICHA_LOCALHOST_ADDRESS=0x...
```

y ejecuta la demostración:

```bash
npm run demo:local
```

La demo muestra la consulta sin ficha, los rechazos (`Ficha inexistente`, `Ficha ya existe`), el evento `FichaActualizada` y la independencia entre las fichas de dos cuentas.

> Si reinicias el nodo, vuelve a desplegar y actualiza la dirección en `.env`.

## Estructura

```
contracts/FichaClinica.sol          contrato
test/FichaClinica.ts                pruebas automatizadas
scripts/deploy-ficha.ts             despliegue local
scripts/demo-ficha-localhost.ts     demostración funcional
hardhat.config.ts, tsconfig.json    configuración
.env.example                        plantilla de variables (.env no se entrega)
```

## Entrega

El ZIP no debe incluir `node_modules`, `artifacts`, `cache`, `.git` ni `.env`, y sí `package-lock.json`:

```bash
zip -r entrega.zip . -x "node_modules/*" "artifacts/*" "cache/*" ".git/*" ".env"
```
