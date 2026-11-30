# Accounts & Ledger Service

Proyecto desarrollado para la prueba técnica Full-Stack de Qik Banco Digital. Permite crear y consultar cuentas bancarias, realizar créditos y débitos, consultar movimientos con filtros y paginación, y obtener un resumen de balance.

## Stack

| Backend | Frontend | Base de datos y herramientas |
| --- | --- | --- |
| NestJS 11, TypeScript, TypeORM, GraphQL, Apollo Server 5, Swagger, JWT, Decimal.js | React Native, Expo SDK 58, TypeScript, Apollo Client, React Navigation, SecureStore | PostgreSQL 16, Redis 7, Docker Compose, Jest, Supertest, React Native Testing Library |

## Arquitectura

El backend está dividido en los módulos `auth`, `users`, `accounts` y `ledger`. Los resolvers reciben las solicitudes GraphQL, los servicios gestionan la lógica de negocio y TypeORM se encarga de la persistencia en PostgreSQL. Redis se utiliza para gestionar las sesiones.

El frontend está organizado por funcionalidades, con pantallas independientes, servicios de API y componentes reutilizables. Los tokens se almacenan mediante SecureStore. Los movimientos y las actualizaciones de saldo se realizan en una misma transacción de base de datos, con bloqueo de cuenta e idempotencia para evitar inconsistencias y operaciones duplicadas.

## Requisitos

- Node.js 24 y npm 11 (versiones utilizadas: 24.21.0 y 11.19.0).
- Git.
- Docker y Docker Compose.
- Expo Go compatible con SDK 58, o un emulador Android / simulador iOS.

## Instalación y ejecución

### 1. Configuración inicial

Clonar el repositorio con `git clone https://github.com/Leuris4/accounts-ledger-service.git` y acceder a la carpeta del proyecto con `cd accounts-ledger-service`.

Crear una copia de cada archivo `.env.example` con el nombre `.env` en su respectiva ubicación: raíz del proyecto, `backend` y `mobile`.

En el `.env` de la raíz se configuran las credenciales y puertos de PostgreSQL y Redis para Docker. Los valores correspondientes del `.env` del backend deben coincidir con los de la raíz. Si el puerto 5432 está ocupado, se puede utilizar el 5433 cambiando `POSTGRES_PORT` en la raíz y `DB_PORT` en el backend.

Generar un secreto JWT con alguna herramienta segura o ejecutando en la consola `node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"`. Colocar el resultado en `JWT_ACCESS_SECRET` del archivo `backend/.env`.

### 2. PostgreSQL y Redis

Con Docker iniciado, ejecutar `docker compose up -d` desde la raíz del proyecto. Se puede consultar el estado de los servicios con `docker compose ps`.

Esperar a que ambos contenedores estén saludables antes de iniciar el backend. Docker crea una instancia local de cada servicio y utiliza volúmenes para conservar los datos entre reinicios.

### 3. Backend

Desde la carpeta `backend`, ejecutar en orden:

1. `npm ci` — instalar las dependencias.
2. `npm run migration:run` — crear la estructura de la base de datos.
3. `npm run start:dev` — iniciar el servidor en modo desarrollo.

El servidor utiliza el puerto 3000 por defecto. La API GraphQL estará disponible en `http://localhost:3000/graphql` y Swagger en `http://localhost:3000/api/docs`.

Para compilar el backend, ejecutar `npm run build`.

### 4. Aplicación móvil

En otra terminal, acceder a la carpeta `mobile` y ejecutar `npm ci`.

Antes de iniciar Expo, configurar `EXPO_PUBLIC_GRAPHQL_URL` en el archivo `mobile/.env` según el entorno utilizado:

| Entorno | URL |
| --- | --- |
| Emulador Android (Android Studio) | `http://10.0.2.2:3000/graphql` |
| Simulador iOS en el mismo Mac que el backend | `http://localhost:3000/graphql` |
| Dispositivo físico Android o iOS | `http://IP_DEL_EQUIPO:3000/graphql` |

Para un dispositivo físico, sustituir `IP_DEL_EQUIPO` por la IP local de la computadora que ejecuta el backend. El teléfono y la computadora deben estar conectados a la misma red local.

Ejecutar `npx expo start --lan --go` y escanear el código QR con Expo Go. Para utilizar un emulador Android o un simulador iOS, presionar `a` o `i` respectivamente, con el entorno correspondiente instalado.

Desde la aplicación se puede registrar un usuario, iniciar sesión y comenzar a crear cuentas.

### Solución de problemas

Si la aplicación no logra conectarse desde un teléfono físico, verificar la IP local del equipo y que el backend y Metro estén ejecutándose. Se puede comprobar la conexión abriendo `http://IP_DEL_EQUIPO:3000/health` (NestJS) y `http://IP_DEL_EQUIPO:8081/status` (Metro) desde el navegador del teléfono, utilizando los puertos configurados.

Si alguno no responde, revisar el firewall y los permisos de red local. En Windows, permitir las conexiones entrantes correspondientes a esos puertos para la red privada, si fuera necesario. Si se modifica el archivo `.env` de la aplicación, reiniciar Expo con `npx expo start --lan --go --clear`.

Si se cambian las credenciales de PostgreSQL después de crear el volumen de Docker, tener en cuenta que las variables de inicialización no modifican automáticamente las credenciales existentes.

## API

Swagger está disponible en `http://localhost:3000/api/docs` y documenta las rutas REST de infraestructura (`GET /` y `GET /health`). Las operaciones bancarias se implementan mediante GraphQL y se pueden consultar y ejecutar en `http://localhost:3000/graphql`.

Se utiliza Apollo Sandbox en lugar del GraphQL Playground clásico debido a su deprecación. Desde Sandbox se puede consultar el esquema, ejecutar queries y mutations y configurar variables y headers. La interfaz de Sandbox necesita acceso a sus recursos externos; también es posible consumir la API mediante solicitudes HTTP POST a `/graphql`.

### Ejemplos de uso

Desde Apollo Sandbox se pueden seleccionar las operaciones y los campos de respuesta en el explorador del esquema. Para probar el flujo completo:

1. Ejecutar la mutación `register` con los campos firstName, lastName, email, password y birthDate dentro de input. Por ejemplo: Demo, User, demo@example.test, DemoPassword2026! y 1998-05-20. Utilizar un correo que no esté registrado. La contraseña debe tener entre 12 y 128 caracteres y el usuario debe ser mayor de edad.
2. Ejecutar `login` con el correo y la contraseña dentro de input, solicitando accessToken y refreshToken como respuesta. En las siguientes operaciones protegidas, agregar el header Authorization con el valor Bearer seguido del accessToken obtenido.
3. Ejecutar `createAccount` con initialDeposit de 1000.00 dentro de input y solicitar el campo id en la respuesta. Guardar ese identificador para las siguientes operaciones. El depósito inicial es opcional.
4. Ejecutar `createTransaction` con los datos de la siguiente tabla, dentro de input, utilizando el ID de la cuenta creada.

| Campo | Crédito | Débito |
| --- | --- | --- |
| accountId | ID de la cuenta | ID de la cuenta |
| amount | 500.25 | 250.00 |
| type | CREDIT | DEBIT |
| description | Demo deposit | Demo withdrawal |
| idempotencyKey | UUID v4 nuevo | Otro UUID v4 nuevo |

Los montos deben enviarse como strings, con un máximo de dos decimales. Para generar un UUID v4 se puede ejecutar `node -e "console.log(require('node:crypto').randomUUID())"`. Si se reintenta una misma operación, conservar la clave y los datos originales. Los débitos superiores al saldo disponible se rechazan sin modificar la cuenta ni sus movimientos.

5. Consultar `accountBalance` pasando el ID de la cuenta como accountId. Si se siguieron los pasos anteriores, el saldo debe ser RD$ 1,250.25, el total de créditos RD$ 1,500.25 y el total de débitos RD$ 250.00.
6. Consultar `transactions` pasando accountId dentro de input. Para probar los filtros, indicar type (CREDIT o DEBIT), fromDate y toDate. Por ejemplo, para consultar los créditos de noviembre de 2026 en República Dominicana, utilizar 2026-11-01T00:00:00-04:00 como fecha inicial y 2026-12-01T00:00:00-04:00 como fecha final. Ajustar las fechas al período que se quiera consultar. Los filtros son opcionales; fromDate es inclusivo y toDate exclusivo. Las fechas requieren formato ISO 8601 con zona horaria explícita. La paginación comienza en 1, con 10 registros por defecto y un máximo de 100 por página.

### Operaciones disponibles

| Operación | Tipo | Parámetros | Autenticación |
| --- | --- | --- | --- |
| health | Query | Ninguno | No |
| register | Mutation | input: RegisterInput | No |
| login | Mutation | input: LoginInput | No |
| refreshToken | Mutation | refreshToken | Refresh token |
| logout | Mutation | Ninguno | JWT |
| me | Query | Ninguno | JWT |
| accounts | Query | Ninguno | JWT |
| account | Query | accountId | JWT |
| createAccount | Mutation | input: CreateAccountInput | JWT |
| accountBalance | Query | accountId | JWT |
| createTransaction | Mutation | input: CreateTransactionInput | JWT |
| transactions | Query | input: TransactionsInput | JWT |

La mutación refreshToken devuelve un nuevo accessToken y refreshToken. Se deben sustituir ambos después de la renovación. La mutación logout revoca la sesión. El access token tiene una duración máxima de 5 minutos; la sesión expira después de 5 minutos de inactividad o 30 minutos desde el inicio de sesión.

## Pruebas automatizadas

### Backend

Para ejecutar las pruebas E2E, PostgreSQL y Redis deben estar en ejecución. Crear una base de datos separada para las pruebas desde la raíz del proyecto con `docker compose exec postgres createdb -U ledger_user accounts_ledger_test`. Si se cambió el usuario de PostgreSQL, sustituir `ledger_user` por el configurado. Este paso solo es necesario la primera vez.

Desde `backend`:

- Pruebas unitarias: `npm test -- --runInBand`.
- Pruebas E2E con cobertura: `npm run test:e2e -- --runInBand --coverage`.
- Lint: `npm run lint`.

Las pruebas E2E utilizan `accounts_ledger_test` y Redis DB 15, y aplican las migraciones automáticamente. Durante la prueba de rollback se genera intencionalmente un error de restricción de PostgreSQL (`23514`, `test_rollback_*`). Es esperado si la prueba termina correctamente.

### Frontend

Desde `mobile`:

- Verificación de TypeScript: `npx tsc --noEmit`.
- Pruebas: `npm test -- --runInBand`.
- Pruebas con cobertura: `npm run test:cov -- --runInBand`.

Las pruebas móviles simulan los servicios de API y la navegación, por lo que no requieren ejecutar el backend. Los selectores nativos de fecha y la integración con el servidor se probaron manualmente en Android e iOS.

### Resultados

| Suite | Pruebas aprobadas | Cobertura de líneas |
| --- | ---: | ---: |
| Backend unitarias | 24/24 | — |
| Backend E2E | 22/22 | 90.92% |
| Frontend | 42/42 | 52.11% |
| Total | 88/88 | — |

Resultados obtenidos durante el desarrollo. La cobertura de frontend corresponde principalmente a pantallas y utilidades; los servicios de API y la gestión de sesiones no se prueban directamente en esas suites.

## Consideraciones técnicas

- Los montos se almacenan en PostgreSQL como `numeric(18,2)` y se procesan con Decimal.js para conservar su precisión. El saldo y los movimientos se actualizan de forma atómica.
- Las contraseñas se protegen con scrypt y salt. Las sesiones se gestionan mediante JWT y Redis, con rotación de refresh tokens y revocación al cerrar sesión.
- No se utiliza caché para los datos financieros; las pantallas consultan el estado del servidor al recuperar el foco.
- Se aplica un override temporal de `@graphql-tools/utils` a la versión `12.0.2` para corregir los avisos [GHSA-7mx3-vvmw-hjmv](https://github.com/advisories/GHSA-7mx3-vvmw-hjmv) y [GHSA-c4qx-w738-7hr3](https://github.com/advisories/GHSA-c4qx-w738-7hr3). Se verificaron lint, compilación y las 46 pruebas del backend después del cambio. El override puede retirarse cuando una actualización compatible de las dependencias padre incluya la corrección.

La auditoría de dependencias de producción del backend se reportó sin vulnerabilidades después del parche. La última auditoría móvil registró tres incidencias moderadas relacionadas con `minimatch` a través de `@expo/fingerprint` ([GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249)). Se recomienda verificar ambos proyectos con `npm audit --omit=dev`. La instalación del backend puede mostrar una advertencia de compatibilidad del plugin de Playground clásico, que no está habilitado.

Este proyecto es una demostración, no un sistema bancario para producción. No contempla transferencias, historial de balance, reversión de movimientos ni soporte offline. Los reintentos idempotentes de movimientos se conservan en memoria mientras la pantalla permanece abierta; ante una apertura de cuenta no confirmada, consultar el listado antes de reintentar.
