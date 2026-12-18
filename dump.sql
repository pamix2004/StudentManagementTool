-- Dane testowe: 6 użytkowników, hasło = e-mail (małymi literami)
-- MySQL dump 10.13  Distrib 8.0.46, for Linux (x86_64)
--
-- Host: localhost    Database: core_service_db
-- ------------------------------------------------------
-- Server version	8.0.46-0ubuntu0.24.04.6

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `calendar_events`
--

DROP TABLE IF EXISTS `calendar_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `calendar_events` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `title` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `start_time` datetime NOT NULL,
  `end_time` datetime NOT NULL,
  `all_day` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `idx_calendar_events_user_start` (`user_id`,`start_time`),
  CONSTRAINT `fk_calendar_events_user_id_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `chk_calendar_events_time_order` CHECK ((`end_time` >= `start_time`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `calendar_events`
--

LOCK TABLES `calendar_events` WRITE;
/*!40000 ALTER TABLE `calendar_events` DISABLE KEYS */;
INSERT INTO `calendar_events` VALUES (1,1,'Wykład - Bazy danych','Sala 204, transakcje i współbieżność','2026-12-15 10:00:00','2026-12-15 11:30:00',0),(2,1,'Laboratorium - Sieci','Lab 7: VLAN-y','2026-12-17 12:00:00','2026-12-17 13:30:00',0),(3,1,'Siłownia',NULL,'2026-12-18 18:00:00','2026-12-18 19:30:00',0),(4,1,'Konsultacje projektu','Pokój 312, dr Malinowski','2026-12-22 14:00:00','2026-12-22 15:00:00',0),(5,1,'Przerwa świąteczna',NULL,'2026-12-23 00:00:00','2027-01-02 00:00:00',1),(6,1,'Egzamin - Sieci komputerowe','Aula A, przynieść legitymację','2027-01-27 09:00:00','2027-01-27 11:00:00',0),(7,1,'Egzamin - Bazy danych',NULL,'2027-02-02 12:00:00','2027-02-02 14:00:00',0),(8,2,'Prosektorium','Kończyna górna','2026-12-14 08:00:00','2026-12-14 11:00:00',0),(9,2,'Seminarium - Biochemia',NULL,'2026-12-16 12:00:00','2026-12-16 13:30:00',0),(10,2,'Praca','Kawiarnia','2026-12-19 10:00:00','2026-12-19 18:00:00',0),(11,2,'Prosektorium','Kończyna dolna','2026-12-21 08:00:00','2026-12-21 11:00:00',0),(12,2,'Wigilia u rodziców',NULL,'2026-12-24 00:00:00','2026-12-25 00:00:00',1),(13,2,'Kolokwium - Anatomia','Kości i stawy','2027-01-12 08:00:00','2027-01-12 10:00:00',0),(14,2,'Egzamin - Biochemia',NULL,'2027-02-08 09:00:00','2027-02-08 12:00:00',0),(15,3,'Ćwiczenia - Prawo cywilne','Sala 1.12','2026-12-15 13:00:00','2026-12-15 14:30:00',0),(16,3,'Wykład - Prawo karne',NULL,'2026-12-16 09:00:00','2026-12-16 10:30:00',0),(17,3,'Legal English',NULL,'2026-12-18 11:00:00','2026-12-18 12:30:00',0),(18,3,'Ćwiczenia - Prawo karne','Kazusy zestaw 3','2026-12-22 09:00:00','2026-12-22 10:30:00',0),(19,3,'Kolokwium - Prawo karne',NULL,'2027-01-15 12:00:00','2027-01-15 13:30:00',0),(20,3,'Egzamin - Prawo cywilne','Ustny, sala 2.05','2027-02-04 10:00:00','2027-02-04 14:00:00',0),(21,4,'Korekta projektu','Pracownia 3','2026-12-14 14:00:00','2026-12-14 17:00:00',0),(22,4,'Rysunek odręczny',NULL,'2026-12-17 08:00:00','2026-12-17 11:00:00',0),(23,4,'Plener - Stare Miasto',NULL,'2026-12-20 10:00:00','2026-12-20 14:00:00',0),(24,4,'Mechanika budowli',NULL,'2026-12-21 10:00:00','2026-12-21 11:30:00',0),(25,4,'Oddanie makiety',NULL,'2027-01-11 00:00:00','2027-01-12 00:00:00',1),(26,4,'Przegląd semestralny','Prezentacja projektów','2027-01-25 09:00:00','2027-01-25 15:00:00',0),(27,5,'Wykład - Mikroekonomia',NULL,'2026-12-14 09:45:00','2026-12-14 11:15:00',0),(28,5,'Laboratorium - Statystyka','Sala komputerowa 0.08','2026-12-16 11:30:00','2026-12-16 13:00:00',0),(29,5,'Koło naukowe',NULL,'2026-12-17 17:00:00','2026-12-17 18:30:00',0),(30,5,'Pociąg do domu',NULL,'2026-12-22 15:10:00','2026-12-22 19:40:00',0),(31,5,'Wystąpienie na kole naukowym','Inflacja w strefie euro','2027-01-14 17:00:00','2027-01-14 18:00:00',0),(32,5,'Egzamin - Statystyka',NULL,'2027-01-29 10:00:00','2027-01-29 12:00:00',0),(33,5,'Egzamin - Mikroekonomia',NULL,'2027-02-05 13:00:00','2027-02-05 15:00:00',0),(34,6,'Praktyczna nauka języka',NULL,'2026-12-14 08:00:00','2026-12-14 09:30:00',0),(35,6,'Wykład - Literatura brytyjska','Modernizm','2026-12-15 11:15:00','2026-12-15 12:45:00',0),(36,6,'Seminarium dyplomowe','Wybór tematu','2026-12-17 15:00:00','2026-12-17 16:30:00',0),(37,6,'Lektorat - niemiecki',NULL,'2026-12-21 13:00:00','2026-12-21 14:30:00',0),(38,6,'Sylwester',NULL,'2026-12-31 00:00:00','2027-01-01 00:00:00',1),(39,6,'Egzamin - Gramatyka opisowa',NULL,'2027-01-26 09:00:00','2027-01-26 11:00:00',0);
/*!40000 ALTER TABLE `calendar_events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `calendar_events_tags`
--

DROP TABLE IF EXISTS `calendar_events_tags`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `calendar_events_tags` (
  `calendar_event_id` bigint NOT NULL,
  `tag_id` bigint NOT NULL,
  PRIMARY KEY (`calendar_event_id`,`tag_id`),
  KEY `idx_calendar_events_tags_tag_id` (`tag_id`),
  CONSTRAINT `fk_calendar_events_tags_calendar_event_id_calendar_events` FOREIGN KEY (`calendar_event_id`) REFERENCES `calendar_events` (`id`),
  CONSTRAINT `fk_calendar_events_tags_tag_id_tags` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `calendar_events_tags`
--

LOCK TABLES `calendar_events_tags` WRITE;
/*!40000 ALTER TABLE `calendar_events_tags` DISABLE KEYS */;
INSERT INTO `calendar_events_tags` VALUES (1,3),(2,4),(3,5),(4,1),(6,4),(6,1),(7,3),(7,1),(8,6),(9,7),(10,8),(11,6),(13,6),(14,7),(15,10),(16,11),(17,12),(18,11),(18,13),(19,11),(19,13),(20,10),(20,13),(21,14),(22,15),(23,15),(23,17),(24,16),(25,14),(26,14),(27,18),(28,19),(28,20),(29,21),(30,22),(31,21),(32,19),(33,18),(34,24),(35,23),(36,26),(37,25),(39,24);
/*!40000 ALTER TABLE `calendar_events_tags` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `decks`
--

DROP TABLE IF EXISTS `decks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `decks` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `title` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_decks_user_id_users` (`user_id`),
  CONSTRAINT `fk_decks_user_id_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `decks`
--

LOCK TABLES `decks` WRITE;
/*!40000 ALTER TABLE `decks` DISABLE KEYS */;
INSERT INTO `decks` VALUES (1,1,'Bazy danych - pojęcia'),(2,1,'Sieci - porty'),(3,2,'Anatomia - kości'),(4,2,'Biochemia - enzymy'),(5,2,'Łacina medyczna'),(6,3,'Kodeks cywilny - artykuły'),(7,3,'Legal English'),(8,4,'Historia architektury'),(9,4,'Materiały budowlane'),(10,5,'Mikroekonomia'),(11,5,'Statystyka - testy'),(12,6,'Phrasal verbs'),(13,6,'Niemiecki - podstawy'),(14,6,'Literatura - autorzy');
/*!40000 ALTER TABLE `decks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `expo_token_table`
--

DROP TABLE IF EXISTS `expo_token_table`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `expo_token_table` (
  `user_id` int NOT NULL,
  `expo_push_token` varchar(255) NOT NULL,
  PRIMARY KEY (`expo_push_token`),
  KEY `idx_expo_token_user` (`user_id`),
  CONSTRAINT `fk_expo_token_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `expo_token_table`
--

LOCK TABLES `expo_token_table` WRITE;
/*!40000 ALTER TABLE `expo_token_table` DISABLE KEYS */;
/*!40000 ALTER TABLE `expo_token_table` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `flashcards`
--

DROP TABLE IF EXISTS `flashcards`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `flashcards` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `deck_id` bigint NOT NULL,
  `front` text NOT NULL,
  `back` text NOT NULL,
  `correct_answers` int NOT NULL DEFAULT '0',
  `incorrect_answers` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `fk_flashcards_deck_id_decks` (`deck_id`),
  CONSTRAINT `fk_flashcards_deck_id_decks` FOREIGN KEY (`deck_id`) REFERENCES `decks` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `flashcards`
--

LOCK TABLES `flashcards` WRITE;
/*!40000 ALTER TABLE `flashcards` DISABLE KEYS */;
INSERT INTO `flashcards` VALUES (1,1,'Klucz główny','Atrybut (lub zbiór) jednoznacznie identyfikujący krotkę',6,1),(2,1,'Klucz obcy','Atrybut odwołujący się do klucza głównego innej tabeli',5,2),(3,1,'ACID','Atomowość, spójność, izolacja, trwałość',3,4),(4,1,'Indeks','Struktura przyspieszająca wyszukiwanie rekordów',4,0),(5,1,'Widok','Wirtualna tabela zdefiniowana zapytaniem SELECT',0,0),(6,1,'Deadlock','Zakleszczenie - transakcje czekają na siebie nawzajem',1,3),(7,2,'HTTP','80',7,0),(8,2,'HTTPS','443',6,1),(9,2,'SSH','22',4,2),(10,2,'DNS','53',2,3),(11,2,'SMTP','25',1,4),(12,3,'Najdłuższa kość człowieka','Kość udowa',8,0),(13,3,'Ile kości ma dorosły człowiek?','206',5,1),(14,3,'Kość łódeczkowata - gdzie?','Nadgarstek (szereg bliższy)',2,5),(15,3,'Kość gnykowa','Jedyna kość nie łącząca się z inną kością',3,2),(16,3,'Kręgi szyjne - ile?','7',6,0),(17,3,'Kość klinowa','Kość podstawy czaszki',0,0),(18,3,'Rzepka','Największa kość trzeszczkowa',4,1),(19,4,'Km','Stężenie substratu przy połowie Vmax',2,3),(20,4,'Inhibicja kompetycyjna','Rośnie Km, Vmax bez zmian',1,4),(21,4,'Koenzym A','Przenośnik grup acylowych',3,1),(22,4,'Kinazy','Enzymy przenoszące grupę fosforanową',0,0),(23,5,'cor','serce',5,0),(24,5,'pulmo','płuco',4,1),(25,5,'ren','nerka',3,0),(26,5,'hepar','wątroba',2,2),(27,6,'Art. 23 KC','Dobra osobiste',4,2),(28,6,'Art. 415 KC','Odpowiedzialność deliktowa na zasadzie winy',6,1),(29,6,'Art. 58 KC','Nieważność czynności prawnej',2,3),(30,6,'Art. 471 KC','Odpowiedzialność kontraktowa',3,3),(31,6,'Art. 118 KC','Terminy przedawnienia',1,4),(32,7,'plaintiff','powód',5,0),(33,7,'defendant','pozwany',5,1),(34,7,'tort','czyn niedozwolony',2,2),(35,7,'statute of limitations','przedawnienie',0,0),(36,7,'liability','odpowiedzialność',3,1),(37,7,'damages','odszkodowanie',4,0),(38,8,'Partenon - styl','Dorycki',4,1),(39,8,'Autor Villa Savoye','Le Corbusier',5,0),(40,8,'Bauhaus - założyciel','Walter Gropius',3,2),(41,8,'Katedra w Chartres - styl','Gotyk',2,1),(42,8,'Fallingwater - autor','Frank Lloyd Wright',0,0),(43,9,'Beton - wytrzymałość na','Ściskanie',3,0),(44,9,'Stal - wytrzymałość na','Rozciąganie i ściskanie',2,2),(45,9,'CLT','Drewno klejone krzyżowo',1,3),(46,10,'Koszt alternatywny','Wartość najlepszej utraconej możliwości',5,1),(47,10,'Dobro Giffena','Popyt rośnie wraz ze wzrostem ceny',2,4),(48,10,'Monopol','Jeden sprzedawca na rynku',6,0),(49,10,'Krańcowa użyteczność','Przyrost użyteczności z dodatkowej jednostki dobra',3,2),(50,10,'Oligopol','Kilku dużych sprzedawców',0,0),(51,11,'Test t-Studenta','Porównanie średnich (małe próby)',3,2),(52,11,'Test chi-kwadrat','Niezależność cech jakościowych',1,3),(53,11,'p-value < 0,05','Odrzucamy H0 (na poziomie 5%)',4,0),(54,11,'ANOVA','Porównanie średnich w więcej niż dwóch grupach',0,0),(55,12,'give up','poddać się, rzucić coś',6,0),(56,12,'put off','odłożyć na później',3,3),(57,12,'come across','natknąć się na',2,4),(58,12,'look forward to','nie móc się doczekać',5,1),(59,12,'turn down','odrzucić (propozycję)',4,2),(60,12,'get over','dojść do siebie po czymś',0,0),(61,13,'der Hund','pies',4,0),(62,13,'die Katze','kot',4,1),(63,13,'das Haus','dom',3,0),(64,13,'lernen','uczyć się',2,2),(65,14,'\'Ulysses\'','James Joyce',3,1),(66,14,'\'The Waste Land\'','T.S. Eliot',1,3),(67,14,'\'To the Lighthouse\'','Virginia Woolf',2,1);
/*!40000 ALTER TABLE `flashcards` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `kanban_boards`
--

DROP TABLE IF EXISTS `kanban_boards`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `kanban_boards` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int DEFAULT NULL,
  `title` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_user_board_title` (`user_id`,`title`),
  CONSTRAINT `kanban_boards_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `kanban_boards`
--

LOCK TABLES `kanban_boards` WRITE;
/*!40000 ALTER TABLE `kanban_boards` DISABLE KEYS */;
INSERT INTO `kanban_boards` VALUES (1,1,'Semestr 5 - Informatyka'),(2,1,'Treningi'),(3,2,'Medycyna - rok 2'),(4,2,'Praca dorywcza'),(5,3,'Prawo - semestr zimowy'),(6,4,'Architektura'),(7,4,'Fotografia'),(8,5,'Ekonomia'),(9,5,'Prywatne'),(10,6,'Filologia angielska');
/*!40000 ALTER TABLE `kanban_boards` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `kanban_cards`
--

DROP TABLE IF EXISTS `kanban_cards`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `kanban_cards` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `title` varchar(255) COLLATE utf8mb4_0900_as_cs NOT NULL,
  `deadline` datetime DEFAULT NULL,
  `priority` enum('low','medium','high') COLLATE utf8mb4_0900_as_cs DEFAULT NULL,
  `kanban_column` bigint DEFAULT NULL,
  `description` text COLLATE utf8mb4_0900_as_cs,
  `archived` tinyint(1) NOT NULL DEFAULT '0',
  `position` varchar(255) COLLATE utf8mb4_0900_as_cs DEFAULT NULL,
  `kanban_board_id` int NOT NULL,
  `archived_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_kanban_cards_column_position` (`kanban_column`,`position`),
  KEY `fk_kanban_cards_board` (`kanban_board_id`),
  CONSTRAINT `fk_kanban_cards_board` FOREIGN KEY (`kanban_board_id`) REFERENCES `kanban_boards` (`id`),
  CONSTRAINT `fk_kanban_cards_kanban_column` FOREIGN KEY (`kanban_column`) REFERENCES `kanban_columns` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_as_cs;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `kanban_cards`
--

LOCK TABLES `kanban_cards` WRITE;
/*!40000 ALTER TABLE `kanban_cards` DISABLE KEYS */;
INSERT INTO `kanban_cards` VALUES (1,'Projekt z baz danych - diagram ERD','2026-12-20 23:59:00','high',2,'Encje, relacje, normalizacja do 3NF',0,'a0',1,NULL),(2,'Lab 7 z sieci - VLAN-y','2026-12-15 10:00:00','medium',1,'Konfiguracja w Packet Tracerze',0,'a0',1,NULL),(3,'Sprawozdanie z laboratorium Javy','2026-12-22 12:00:00','medium',3,NULL,0,'a0',1,NULL),(4,'Przeczytać rozdział o transakcjach',NULL,'low',1,'Izolacja transakcji, ACID',0,'a1',1,NULL),(5,'Zapisać się na egzamin z sieci','2026-12-16 23:59:00','high',1,'Zapisy w USOS',0,'a2',1,NULL),(6,'Zadania z algorytmów - lista 5','2027-01-08 08:00:00','medium',2,'Programowanie dynamiczne',0,'a1',1,NULL),(7,'Kolokwium z Javy - powtórka','2026-12-11 12:00:00','high',4,'Strumienie, kolekcje, wyjątki',0,'a0',1,NULL),(8,'Lab 6 z sieci - routing statyczny',NULL,NULL,4,NULL,0,'a1',1,NULL),(9,'Stara karta - konsultacje',NULL,'low',NULL,'Przeniesione na styczeń',1,NULL,1,'2026-12-01 17:01:00.000000'),(10,'Basen - 1,5 km','2026-12-21 18:00:00','low',5,NULL,0,'a0',2,NULL),(11,'Siłownia - nogi',NULL,NULL,5,NULL,0,'a1',2,NULL),(12,'Bieg 5 km',NULL,NULL,6,'Czas 27:40',0,'a0',2,NULL),(13,'Kości kończyny górnej','2026-12-19 08:00:00','high',8,'Atlas Sobotty, rozdz. 3',0,'a0',3,NULL),(14,'Cykl Krebsa - schemat','2026-12-14 08:00:00','high',8,'Narysować z pamięci',0,'a1',3,NULL),(15,'Mięśnie przedramienia','2027-01-10 08:00:00','medium',7,NULL,0,'a0',3,NULL),(16,'Enzymy - kinetyka Michaelisa-Menten',NULL,'medium',7,NULL,0,'a1',3,NULL),(17,'Kolokwium z histologii','2026-12-09 09:00:00','high',9,'Zdane na 4',0,'a0',3,NULL),(18,'Glikoliza',NULL,NULL,9,NULL,0,'a1',3,NULL),(19,'Zwrócić książki do biblioteki','2026-12-12 15:00:00','low',8,NULL,0,'a2',3,NULL),(20,'Notatki z wykładu 4 (stare)',NULL,NULL,NULL,NULL,1,NULL,3,'2026-12-02 17:02:00.000000'),(21,'Zmiana sobota 10-18','2026-12-19 10:00:00','medium',10,NULL,0,'a0',4,NULL),(22,'Wysłać grafik na styczeń','2026-12-17 20:00:00','high',10,NULL,0,'a1',4,NULL),(23,'Zmiana środa 16-22',NULL,NULL,11,NULL,0,'a0',4,NULL),(24,'Kodeks cywilny - księga I','2026-12-21 20:00:00','high',13,'Art. 1-125',0,'a0',5,NULL),(25,'Kazusy z prawa karnego - zestaw 3','2026-12-17 09:00:00','high',12,NULL,0,'a0',5,NULL),(26,'Orzeczenie SN III CZP 12/20',NULL,'medium',12,'Podsumować na ćwiczenia',0,'a1',5,NULL),(27,'Zasady odpowiedzialności karnej','2027-01-15 12:00:00','medium',13,NULL,0,'a1',5,NULL),(28,'Esej po angielsku - Legal English','2027-01-07 23:59:00','medium',12,'250-300 słów',0,'a2',5,NULL),(29,'Wstęp do prawoznawstwa - konspekt',NULL,NULL,14,NULL,0,'a0',5,NULL),(30,'Czynności prawne - notatki',NULL,'low',14,NULL,0,'a1',5,NULL),(31,'Stare kazusy (rok temu)',NULL,NULL,NULL,NULL,1,NULL,5,'2026-12-03 17:03:00.000000'),(32,'Ksero z biblioteki',NULL,'low',NULL,NULL,1,NULL,5,'2026-12-04 17:04:00.000000'),(33,'Makieta domu jednorodzinnego','2027-01-11 10:00:00','high',17,'Skala 1:100, tektura',0,'a0',6,NULL),(34,'Rzuty i przekroje - plansza A1','2026-12-16 10:00:00','high',17,NULL,0,'a1',6,NULL),(35,'Szkice plenerowe - 5 sztuk','2026-12-23 12:00:00','medium',16,'Stare Miasto',0,'a0',6,NULL),(36,'Obliczenia belki stropowej','2027-01-05 08:00:00','medium',16,NULL,0,'a1',6,NULL),(37,'Kupić papier i cienkopisy','2026-12-13 18:00:00','low',16,NULL,0,'a2',6,NULL),(38,'Pawilon wystawowy - koncepcja',NULL,NULL,15,'Inspiracja: drewno + szkło',0,'a0',6,NULL),(39,'Nauczyć się Rhino',NULL,'low',15,NULL,0,'a1',6,NULL),(40,'Perspektywa dwuzbieżna - ćwiczenia',NULL,NULL,18,NULL,0,'a0',6,NULL),(41,'Wycena materiałów - stara',NULL,NULL,NULL,NULL,1,NULL,6,'2026-12-05 17:05:00.000000'),(42,'Zdjęcia nocne mostów',NULL,'low',19,NULL,0,'a0',7,NULL),(43,'Wywołać film',NULL,NULL,20,NULL,0,'a0',7,NULL),(44,'Projekt ze statystyki - regresja','2026-12-20 23:59:00','high',22,'Dane z GUS, model liniowy',0,'a0',8,NULL),(45,'Zadania z mikro - elastyczność','2026-12-15 08:00:00','medium',22,NULL,0,'a1',8,NULL),(46,'Prezentacja na koło naukowe','2027-01-09 17:00:00','high',22,'Inflacja w strefie euro',0,'a2',8,NULL),(47,'Tabele przestawne - tutorial',NULL,'low',21,NULL,0,'a0',8,NULL),(48,'Test chi-kwadrat - powtórka','2027-01-14 10:00:00','medium',21,NULL,0,'a1',8,NULL),(49,'Krzywe obojętności',NULL,NULL,23,NULL,0,'a0',8,NULL),(50,'Opłacić akademik','2026-12-10 23:59:00','high',23,NULL,0,'a1',8,NULL),(51,'Ankieta do projektu (porzucona)',NULL,NULL,NULL,NULL,1,NULL,8,'2026-12-06 17:06:00.000000'),(52,'Prezenty świąteczne','2026-12-22 20:00:00','medium',24,'Mama, tata, brat',0,'a0',9,NULL),(53,'Bilet na pociąg do domu','2026-12-16 23:59:00','high',24,NULL,0,'a1',9,NULL),(54,'Dentysta',NULL,NULL,25,NULL,0,'a0',9,NULL),(55,'Przeczytać \'Mrs Dalloway\'','2026-12-28 20:00:00','medium',27,'Rozdziały 1-4',0,'a0',10,NULL),(56,'Esej o modernizmie','2027-01-12 23:59:00','high',26,'1500 słów, MLA',0,'a0',10,NULL),(57,'Ćwiczenia - czasy przeszłe','2026-12-14 08:00:00','medium',27,NULL,0,'a1',10,NULL),(58,'Wybrać promotora','2026-12-17 12:00:00','high',26,'Seminarium dyplomowe',0,'a1',10,NULL),(59,'Niemiecki - lekcja 8',NULL,'low',26,NULL,0,'a2',10,NULL),(60,'Fonetyka - transkrypcja',NULL,NULL,28,NULL,0,'a0',10,NULL),(61,'Bibliografia do pracy - wstępna','2027-01-20 12:00:00','medium',26,NULL,0,'a3',10,NULL),(62,'Stary plan zajęć',NULL,NULL,NULL,NULL,1,NULL,10,'2026-12-07 17:07:00.000000');
/*!40000 ALTER TABLE `kanban_cards` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `kanban_cards_tags`
--

DROP TABLE IF EXISTS `kanban_cards_tags`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `kanban_cards_tags` (
  `kanban_card_id` bigint NOT NULL,
  `tag_id` bigint NOT NULL,
  PRIMARY KEY (`kanban_card_id`,`tag_id`),
  KEY `idx_kanban_cards_tags_tag_id` (`tag_id`),
  CONSTRAINT `fk_kanban_cards_tags_card` FOREIGN KEY (`kanban_card_id`) REFERENCES `kanban_cards` (`id`),
  CONSTRAINT `fk_kanban_cards_tags_tag` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `kanban_cards_tags`
--

LOCK TABLES `kanban_cards_tags` WRITE;
/*!40000 ALTER TABLE `kanban_cards_tags` DISABLE KEYS */;
INSERT INTO `kanban_cards_tags` VALUES (1,3),(1,1),(2,4),(3,2),(4,3),(5,4),(5,1),(6,1),(7,2),(8,4),(10,5),(11,5),(12,5),(13,6),(14,7),(15,6),(16,7),(18,7),(20,6),(21,8),(22,8),(23,8),(24,10),(25,11),(25,13),(26,10),(27,11),(28,12),(30,10),(31,11),(33,14),(34,14),(34,15),(35,15),(36,16),(38,14),(39,17),(40,15),(42,17),(43,17),(44,19),(44,20),(45,18),(46,21),(47,20),(48,19),(49,18),(50,22),(51,19),(52,22),(53,22),(54,22),(55,23),(56,23),(57,24),(58,26),(59,25),(60,24),(61,26);
/*!40000 ALTER TABLE `kanban_cards_tags` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `kanban_columns`
--

DROP TABLE IF EXISTS `kanban_columns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `kanban_columns` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `kanban_board_id` int NOT NULL,
  `position` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  `wip_limit` tinyint DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_kanban_board_id` (`kanban_board_id`),
  CONSTRAINT `kanban_columns_ibfk_1` FOREIGN KEY (`kanban_board_id`) REFERENCES `kanban_boards` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `kanban_columns`
--

LOCK TABLES `kanban_columns` WRITE;
/*!40000 ALTER TABLE `kanban_columns` DISABLE KEYS */;
INSERT INTO `kanban_columns` VALUES (1,'Do zrobienia',1,'a0',NULL),(2,'W trakcie',1,'a1',3),(3,'Do sprawdzenia',1,'a2',2),(4,'Zrobione',1,'a3',NULL),(5,'Plan',2,'a0',NULL),(6,'Zrobione',2,'a1',NULL),(7,'Backlog',3,'a0',NULL),(8,'Ten tydzień',3,'a1',4),(9,'Zrobione',3,'a2',NULL),(10,'Zmiany',4,'a0',NULL),(11,'Rozliczone',4,'a1',NULL),(12,'Do przeczytania',5,'a0',NULL),(13,'Czytam',5,'a1',2),(14,'Przeczytane',5,'a2',NULL),(15,'Pomysły',6,'a0',NULL),(16,'Do zrobienia',6,'a1',5),(17,'W trakcie',6,'a2',2),(18,'Gotowe',6,'a3',NULL),(19,'Do zrobienia',7,'a0',NULL),(20,'Zrobione',7,'a1',NULL),(21,'Do zrobienia',8,'a0',NULL),(22,'W trakcie',8,'a1',2),(23,'Zrobione',8,'a2',NULL),(24,'Do zrobienia',9,'a0',NULL),(25,'Zrobione',9,'a1',NULL),(26,'Do zrobienia',10,'a0',NULL),(27,'W trakcie',10,'a1',2),(28,'Zrobione',10,'a2',NULL);
/*!40000 ALTER TABLE `kanban_columns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notes`
--

DROP TABLE IF EXISTS `notes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notes` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `body` text,
  `position` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  `user_id` int DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id_position_index` (`user_id`,`position`),
  CONSTRAINT `fk_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notes`
--

LOCK TABLES `notes` WRITE;
/*!40000 ALTER TABLE `notes` DISABLE KEYS */;
INSERT INTO `notes` VALUES (1,'1NF - wartości atomowe\n2NF - brak zależności częściowych\n3NF - brak zależności przechodnich','a0',1,'Normalizacja'),(2,'Fizyczna, łącza danych, sieciowa, transportowa, sesji, prezentacji, aplikacji','a1',1,'Model OSI'),(3,'Function, Predicate, Supplier, Consumer\nMetody domyślne w interfejsach','a2',1,'Java - interfejsy funkcyjne'),(4,'Mleko, chleb, jajka, makaron','a3',1,'Lista zakupów'),(5,'- czy projekt może być w parach?\n- termin oddania sprawozdania','a4',1,'Pytania do prowadzącego'),(6,'Tętnica wieńcowa lewa: gałąź międzykomorowa przednia i okalająca\nTętnica wieńcowa prawa','a0',2,'Krążenie wieńcowe'),(7,'Glikoliza: 2 ATP\nCykl Krebsa: 2 ATP\nŁańcuch oddechowy: ok. 34 ATP','a1',2,'ATP - bilans'),(8,'Pon - anatomia\nWt - biochemia\nŚr - histologia\nCzw - anatomia\nPt - wolne','a2',2,'Plan powtórek'),(9,'Min. 7 h przed kolokwium!','a3',2,'Sen'),(10,'Umyślność: zamiar bezpośredni, ewentualny\nNieumyślność: lekkomyślność, niedbalstwo','a0',3,'Rodzaje winy'),(11,'Pełna - od 18 lat\nOgraniczona - 13-18 lat\nBrak - poniżej 13 lat','a1',3,'Zdolność do czynności prawnych'),(12,'plaintiff - powód\ndefendant - pozwany\nbreach of contract - naruszenie umowy','a2',3,'Legal English - słówka'),(13,'Esej - 7 stycznia\nKolokwium z karnego - 15 stycznia','a3',3,'Terminy'),(14,'Rzuty: 1:100 lub 1:50\nDetale: 1:10, 1:5\nZagospodarowanie: 1:500','a0',4,'Skale rysunków'),(15,'Stałe, zmienne, wyjątkowe\nŚnieg, wiatr - wg Eurokodu','a1',4,'Obciążenia'),(16,'Peter Zumthor - Termy w Vals\nTadao Ando - Kościół Światła','a2',4,'Inspiracje'),(17,'Obiektyw 35 mm f/1.8, statyw','a3',4,'Sprzęt foto'),(18,'E = (%zmiana Q) / (%zmiana P)\n|E| > 1 - popyt elastyczny','a0',5,'Elastyczność cenowa popytu'),(19,'Dane -> Analiza danych -> Regresja\nFunkcja REGLINP','a1',5,'Regresja liniowa w Excelu'),(20,'Co drugi czwartek 17:00, sala 105','a2',5,'Koło naukowe - spotkania'),(21,'Mama - książka\nTata - kubek termiczny\nBrat - gra planszowa','a3',5,'Prezenty'),(22,'Średnia, wariancja, odchylenie standardowe\nWspółczynnik zmienności = s / średnia','a4',5,'Wzory - statystyka'),(23,'Virginia Woolf, James Joyce, T.S. Eliot\nStrumień świadomości','a0',6,'Modernizm - autorzy'),(24,'had + III forma\nCzynność wcześniejsza od innej czynności w przeszłości','a1',6,'Past Perfect'),(25,'1. Narrator w prozie Woolf\n2. Neologizmy w języku młodzieżowym','a2',6,'Temat pracy - pomysły'),(26,'der (m), die (f), das (n)\nliczba mnoga: die','a3',6,'Niemiecki - rodzajniki');
/*!40000 ALTER TABLE `notes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notes_tags`
--

DROP TABLE IF EXISTS `notes_tags`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notes_tags` (
  `note_id` bigint NOT NULL,
  `tag_id` bigint NOT NULL,
  PRIMARY KEY (`note_id`,`tag_id`),
  KEY `fk_tag_id` (`tag_id`),
  CONSTRAINT `fk_note_id` FOREIGN KEY (`note_id`) REFERENCES `notes` (`id`),
  CONSTRAINT `fk_tag_id` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notes_tags`
--

LOCK TABLES `notes_tags` WRITE;
/*!40000 ALTER TABLE `notes_tags` DISABLE KEYS */;
INSERT INTO `notes_tags` VALUES (1,3),(2,4),(3,2),(5,1),(6,6),(7,7),(9,9),(10,11),(11,10),(12,12),(13,13),(14,15),(15,16),(16,14),(17,17),(18,18),(19,19),(19,20),(20,21),(21,22),(22,19),(23,23),(24,24),(25,26),(26,25);
/*!40000 ALTER TABLE `notes_tags` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pomodoro_timers`
--

DROP TABLE IF EXISTS `pomodoro_timers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pomodoro_timers` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `kind` enum('FOCUS','BREAK') NOT NULL,
  `status` enum('RUNNING','PAUSED','ACKNOWLEDGED') NOT NULL,
  `expires_at` datetime(6) DEFAULT NULL,
  `remaining_ms` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_pomodoro_timers_user` (`user_id`),
  CONSTRAINT `fk_pomodoro_timers_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pomodoro_timers`
--

LOCK TABLES `pomodoro_timers` WRITE;
/*!40000 ALTER TABLE `pomodoro_timers` DISABLE KEYS */;
INSERT INTO `pomodoro_timers` VALUES (1,1,'FOCUS','ACKNOWLEDGED','2026-12-17 16:25:00.000000',NULL),(2,2,'FOCUS','PAUSED',NULL,900000),(3,3,'BREAK','ACKNOWLEDGED','2026-12-16 19:05:00.000000',NULL),(4,5,'FOCUS','ACKNOWLEDGED','2026-12-18 09:50:00.000000',NULL);
/*!40000 ALTER TABLE `pomodoro_timers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tags`
--

DROP TABLE IF EXISTS `tags`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tags` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(255) DEFAULT NULL,
  `user_id` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_name_user_id` (`name`,`user_id`),
  KEY `fk_tags_user_id` (`user_id`),
  CONSTRAINT `fk_tags_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tags`
--

LOCK TABLES `tags` WRITE;
/*!40000 ALTER TABLE `tags` DISABLE KEYS */;
INSERT INTO `tags` VALUES (1,'Studia',1),(2,'Java',1),(3,'Bazy danych',1),(4,'Sieci',1),(5,'Sport',1),(6,'Anatomia',2),(7,'Biochemia',2),(8,'Praca',2),(9,'Zdrowie',2),(10,'Prawo cywilne',3),(11,'Prawo karne',3),(12,'Angielski',3),(13,'Ważne',3),(14,'Projekt',4),(15,'Rysunek',4),(16,'Konstrukcje',4),(17,'Hobby',4),(18,'Mikroekonomia',5),(19,'Statystyka',5),(20,'Excel',5),(21,'Koło naukowe',5),(22,'Prywatne',5),(23,'Literatura',6),(24,'Gramatyka',6),(25,'Niemiecki',6),(26,'Praca dyplomowa',6);
/*!40000 ALTER TABLE `tags` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tokens`
--

DROP TABLE IF EXISTS `tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tokens` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `refresh_token` varchar(36) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `user_id` int NOT NULL,
  `revoked` tinyint(1) NOT NULL DEFAULT '0',
  `refreshed_at` datetime DEFAULT NULL,
  `replaced_by_token_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_tokens_user_id_users` (`user_id`),
  KEY `fk_tokens_replaced_by_tokens` (`replaced_by_token_id`),
  CONSTRAINT `fk_tokens_replaced_by_tokens` FOREIGN KEY (`replaced_by_token_id`) REFERENCES `tokens` (`id`),
  CONSTRAINT `fk_tokens_user_id_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tokens`
--

LOCK TABLES `tokens` WRITE;
/*!40000 ALTER TABLE `tokens` DISABLE KEYS */;
/*!40000 ALTER TABLE `tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(512) NOT NULL,
  `verified` tinyint(1) NOT NULL DEFAULT '0',
  `password` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'anna.kowalska@student.pl',1,'$2a$12$78T2zKYhME63UyZ6Jy.ji.TTqSFJpk4H7mm82nxoMCkHcP1CslEtG'),(2,'jan.nowak@student.pl',1,'$2a$12$igEjkfB2XP/cAYmtgaMdkuDzHybksyy.LbuRe0VGdrt2cRhoKepD2'),(3,'kasia.wisniewska@student.pl',1,'$2a$12$XMxX2cTaI85qtZpydMDcRuaQVd3XFJy6sBE4LAXwqfhiRnjmfPXfm'),(4,'piotr.zielinski@student.pl',1,'$2a$12$SKjCYTKxxRTX6lzDBQwOYO8jxlWs.dlLb8iASvGdWn6gdfiHQoME.'),(5,'ola.wojcik@student.pl',1,'$2a$12$047rKgN66XsrI2Na8yiyGuEGXFYvApbS/x0pKI4IBFVDkQ6X2qKcK'),(6,'michal.lewandowski@student.pl',1,'$2a$12$YhTQhmwRmH3vCXrBAhPxvugtTjJQ.LIc6HPSXhVJfRuYQkYN.Xmde');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-14 20:12:22
