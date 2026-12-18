# StudentManagementTool

> **Praca inżynierska** — system do zarządzania czasem i nauką dla studentów (kalendarz, notatki/kanban, Pomodoro, statystyki), w architekturze mikroserwisowej z aplikacją webową i mobilną.

## Architektura

| Moduł | Technologia | Port |
|---|---|---|
| `eureka-server` | Spring Boot 4 / Spring Cloud — rejestr usług | 8761 |
| `api-gateway` | Spring Cloud Gateway (WebMVC), weryfikacja JWT | 8080 |
| `core-service` | Spring Boot, JPA, MySQL — główna logika | 8081 |
| `helper-service` | Spring Boot — maile i powiadomienia push (konsument RabbitMQ) | 8085 |
| `website-frontend` | Next.js 16 / React 19 / Tailwind | 3000 |
| `android-app/ProductivityTool` | Expo / React Native (dev client) | — |
| `locus-tests` | Testy obciążeniowe (Locust) | — |

Infrastruktura: **MySQL 8** (`localhost:3306`, baza `core_service_db`) oraz **RabbitMQ** (`localhost:5672`, `guest/guest`, kolejka `q.helper-service`).

## Wymagania

- JDK 21
- Node.js 20+
- Docker (MySQL i RabbitMQ) lub lokalne instalacje
- Android SDK / emulator lub telefon — tylko dla aplikacji mobilnej

## Uruchomienie

### 1. Klonowanie

```bash
git clone https://github.com/pamix2004/StudentManagementTool.git
cd StudentManagementTool
```

### 2. Baza danych i kolejka

```bash
docker run -d --name smt-mysql -p 3306:3306 \
  -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=core_service_db mysql:8

docker run -d --name smt-rabbit -p 5672:5672 -p 15672:15672 rabbitmq:3-management
```

Import schematu i danych (dump nie zawiera `CREATE DATABASE`, baza musi istnieć). Hibernate działa w trybie `ddl-auto=validate`, więc **bez importu dumpa `core-service` nie wystartuje**.

W repozytorium są dwa dumpy bazy:

- `dump.sql` — dump z przykładowymi danymi aplikacji (6 kont testowych, hasło = e-mail małymi literami),
- `loadtest_dump.sql` — dump z danymi do testów obciążeniowych Locust (`locus-tests/locustfile.py`).

```bash
# dane aplikacji
docker exec -i smt-mysql mysql -uroot -proot core_service_db < dump.sql
# lub dane do testów obciążeniowych Locust
docker exec -i smt-mysql mysql -uroot -proot core_service_db < loadtest_dump.sql
```

### 3. Pliki `.env`

Pliki `.env*` są w `.gitignore` — trzeba je utworzyć ręcznie. Serwisy Spring wczytują je z classpath (`src/main/resources/.env`, format `.properties`).

`app.secretKey` musi być **identyczny** w `api-gateway` i `core-service` i mieć **min. 32 znaki** (HMAC-SHA256).

**`core-service/src/main/resources/.env`**

```properties
DB_USERNAME=root
DB_PASSWORD=root
app.secretKey=zmien-mnie-na-losowy-string-min-32-znaki-1234567890
# opcjonalnie — baza linków w mailach (domyślnie http://<IP w sieci lokalnej>:3000)
# ACTIVATION_LINK_BASE_URL=http://localhost:3000
# WEB_APP_PORT=3000
```

**`api-gateway/src/main/resources/.env`**

```properties
app.secretKey=zmien-mnie-na-losowy-string-min-32-znaki-1234567890
```

**`helper-service/src/main/resources/.env`**

```properties
spring.mail.password=HASLO_APLIKACJI_SMTP
```

Host (`smtp.fastmail.com:587`) i login SMTP są ustawione w `helper-service/src/main/resources/application.properties`. Aby użyć własnej skrzynki, nadpisz w `.env` także `spring.mail.host` i `spring.mail.username`. Bez poprawnego hasła nie będą wysyłane maile aktywacyjne ani do resetu hasła.

**`website-frontend/.env.local`** (opcjonalnie — to wartość domyślna)

```
API_URL=http://localhost:8080
```

### 4. Start serwisów

Każdy w osobnym terminalu, w tej kolejności:

```bash
cd eureka-server    && ./mvnw spring-boot:run   # :8761
cd core-service     && ./mvnw spring-boot:run   # :8081
cd helper-service   && ./mvnw spring-boot:run   # :8085
cd api-gateway      && ./mvnw spring-boot:run   # :8080
cd website-frontend && npm install && npm run dev   # :3000
```

Aplikacja webowa: <http://localhost:3000>. Panel Eureka: <http://localhost:8761>.

Gateway kieruje `/core-service/**` przez Eurekę (`lb://CORE-SERVICE`), więc zaraz po starcie, zanim `core-service` się zarejestruje, możliwe są chwilowe odpowiedzi 503.

### 5. Aplikacja mobilna (opcjonalnie)

```bash
cd android-app/ProductivityTool
npm install
npx expo run:android
```

Projekt używa `expo-dev-client`, więc wymaga dev builda — **Expo Go nie zadziała**. Adres API wyznaczany jest automatycznie z IP komputera, na którym działa Metro (port gatewaya 8080); telefon musi być w tej samej sieci. W razie potrzeby nadpisz go w `android-app/ProductivityTool/.env.local`:

```
EXPO_PUBLIC_API_URL=http://<IP-komputera>:8080
```

### 6. Testy obciążeniowe (opcjonalnie)

Najlepiej na danych z `loadtest_dump.sql`:

```bash
cd locus-tests
pip install locust
locust -f locustfile.py --host http://localhost:8080
```

Panel Locusta: <http://localhost:8089>.
