CREATE DATABASE  IF NOT EXISTS `retail_inventory_db` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;
USE `retail_inventory_db`;
-- MySQL dump 10.13  Distrib 8.0.41, for Win64 (x86_64)
--
-- Host: localhost    Database: retail_inventory_db
-- ------------------------------------------------------
-- Server version	8.0.41

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `notification_id` int NOT NULL AUTO_INCREMENT,
  `alert_key` varchar(255) NOT NULL,
  `alert_type` varchar(100) NOT NULL,
  `severity` varchar(30) NOT NULL,
  `title` varchar(255) NOT NULL,
  `message` text,
  `product_name` varchar(255) DEFAULT NULL,
  `store_name` varchar(255) DEFAULT NULL,
  `current_stock` int DEFAULT NULL,
  `reorder_level` int DEFAULT NULL,
  `supplier_name` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `is_read` tinyint(1) DEFAULT '0',
  `read_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`notification_id`),
  UNIQUE KEY `alert_key` (`alert_key`)
) ENGINE=InnoDB AUTO_INCREMENT=1741 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` VALUES (1,'LOW_STOCK:27:1','LOW STOCK','HIGH','Water Bottle needs replenishment','Stock at RetailIQ Delhi has fallen below the reorder level.','Water Bottle','RetailIQ Delhi',3,15,NULL,'2026-11-24 07:27:42',1,'2026-11-25 07:38:58'),(2,'LOW_STOCK:20:1','LOW STOCK','HIGH','Study Table needs replenishment','Stock at RetailIQ Delhi has fallen below the reorder level.','Study Table','RetailIQ Delhi',3,5,NULL,'2026-11-24 07:27:42',1,'2026-11-25 07:39:32'),(3,'LOW_STOCK:13:1','LOW STOCK','HIGH','Face Wash needs replenishment','Stock at RetailIQ Delhi has fallen below the reorder level.','Face Wash','RetailIQ Delhi',3,15,NULL,'2026-11-24 07:27:42',1,'2026-11-25 07:41:56'),(4,'LOW_STOCK:6:1','LOW STOCK','HIGH','Mixer Grinder needs replenishment','Stock at RetailIQ Delhi has fallen below the reorder level.','Mixer Grinder','RetailIQ Delhi',3,8,NULL,'2026-11-24 07:27:42',0,NULL),(5,'LOW_STOCK:26:2','LOW STOCK','HIGH','Dinner Set needs replenishment','Stock at RetailIQ Gurugram has fallen below the reorder level.','Dinner Set','RetailIQ Gurugram',3,6,NULL,'2026-11-24 07:27:42',1,'2026-11-24 13:30:42'),(6,'LOW_STOCK:19:2','LOW STOCK','HIGH','Office Chair needs replenishment','Stock at RetailIQ Gurugram has fallen below the reorder level.','Office Chair','RetailIQ Gurugram',3,5,NULL,'2026-11-24 07:27:42',0,NULL),(7,'LOW_STOCK:12:2','LOW STOCK','HIGH','Green Tea 250g needs replenishment','Stock at RetailIQ Gurugram has fallen below the reorder level.','Green Tea 250g','RetailIQ Gurugram',3,15,NULL,'2026-11-24 07:27:42',0,NULL),(8,'LOW_STOCK:5:2','LOW STOCK','HIGH','Power Bank 10000mAh needs replenishment','Stock at RetailIQ Gurugram has fallen below the reorder level.','Power Bank 10000mAh','RetailIQ Gurugram',3,10,NULL,'2026-11-24 07:27:42',0,NULL),(9,'LOW_STOCK:29:1','LOW STOCK','HIGH','Denim Jeans needs replenishment','Stock at RetailIQ Delhi has fallen below the reorder level.','Denim Jeans','RetailIQ Delhi',8,10,NULL,'2026-11-24 07:27:42',0,NULL),(10,'LOW_STOCK:24:1','LOW STOCK','HIGH','Skipping Rope needs replenishment','Stock at RetailIQ Delhi has fallen below the reorder level.','Skipping Rope','RetailIQ Delhi',8,20,NULL,'2026-11-24 07:27:42',0,NULL),(11,'LOW_STOCK:14:1','LOW STOCK','HIGH','Shampoo 650ml needs replenishment','Stock at RetailIQ Delhi has fallen below the reorder level.','Shampoo 650ml','RetailIQ Delhi',8,15,NULL,'2026-11-24 07:27:42',0,NULL),(12,'LOW_STOCK:9:1','LOW STOCK','HIGH','Basmati Rice 5kg needs replenishment','Stock at RetailIQ Delhi has fallen below the reorder level.','Basmati Rice 5kg','RetailIQ Delhi',8,20,NULL,'2026-11-24 07:27:42',0,NULL),(13,'LOW_STOCK:4:1','LOW STOCK','HIGH','USB-C Charger needs replenishment','Stock at RetailIQ Delhi has fallen below the reorder level.','USB-C Charger','RetailIQ Delhi',8,12,NULL,'2026-11-24 07:27:42',0,NULL),(14,'LOW_STOCK:28:2','LOW STOCK','HIGH','Casual T-Shirt needs replenishment','Stock at RetailIQ Gurugram has fallen below the reorder level.','Casual T-Shirt','RetailIQ Gurugram',8,15,NULL,'2026-11-24 07:27:42',0,NULL),(15,'LOW_STOCK:18:2','LOW STOCK','HIGH','Desk Organizer needs replenishment','Stock at RetailIQ Gurugram has fallen below the reorder level.','Desk Organizer','RetailIQ Gurugram',8,15,NULL,'2026-11-24 07:27:42',0,NULL),(16,'LOW_STOCK:13:2','LOW STOCK','HIGH','Face Wash needs replenishment','Stock at RetailIQ Gurugram has fallen below the reorder level.','Face Wash','RetailIQ Gurugram',8,15,NULL,'2026-11-24 07:27:42',0,NULL),(17,'OVERSTOCK:29:2','OVERSTOCK','MEDIUM','Denim Jeans is overstocked','Inventory at RetailIQ Gurugram is significantly above the reorder level.','Denim Jeans','RetailIQ Gurugram',78,10,NULL,'2026-11-24 07:27:42',0,NULL),(18,'OVERSTOCK:27:2','OVERSTOCK','MEDIUM','Water Bottle is overstocked','Inventory at RetailIQ Gurugram is significantly above the reorder level.','Water Bottle','RetailIQ Gurugram',74,15,NULL,'2026-11-24 07:27:42',0,NULL),(19,'OVERSTOCK:25:2','OVERSTOCK','MEDIUM','Non-Stick Pan is overstocked','Inventory at RetailIQ Gurugram is significantly above the reorder level.','Non-Stick Pan','RetailIQ Gurugram',70,10,NULL,'2026-11-24 07:27:42',0,NULL),(20,'OVERSTOCK:22:2','OVERSTOCK','MEDIUM','Yoga Mat is overstocked','Inventory at RetailIQ Gurugram is significantly above the reorder level.','Yoga Mat','RetailIQ Gurugram',64,15,NULL,'2026-11-24 07:27:42',0,NULL),(21,'OVERSTOCK:21:2','OVERSTOCK','MEDIUM','Bookshelf is overstocked','Inventory at RetailIQ Gurugram is significantly above the reorder level.','Bookshelf','RetailIQ Gurugram',62,4,NULL,'2026-11-24 07:27:42',0,NULL),(22,'OVERSTOCK:20:2','OVERSTOCK','MEDIUM','Study Table is overstocked','Inventory at RetailIQ Gurugram is significantly above the reorder level.','Study Table','RetailIQ Gurugram',60,5,NULL,'2026-11-24 07:27:42',0,NULL),(23,'OVERSTOCK:15:2','OVERSTOCK','MEDIUM','Body Lotion is overstocked','Inventory at RetailIQ Gurugram is significantly above the reorder level.','Body Lotion','RetailIQ Gurugram',50,12,NULL,'2026-11-24 07:27:42',0,NULL),(24,'OVERSTOCK:30:1','OVERSTOCK','MEDIUM','Baseball Cap is overstocked','Inventory at RetailIQ Delhi is significantly above the reorder level.','Baseball Cap','RetailIQ Delhi',50,12,NULL,'2026-11-24 07:27:42',0,NULL),(25,'OVERSTOCK:26:1','OVERSTOCK','MEDIUM','Dinner Set is overstocked','Inventory at RetailIQ Delhi is significantly above the reorder level.','Dinner Set','RetailIQ Delhi',46,6,NULL,'2026-11-24 07:27:42',0,NULL),(26,'OVERSTOCK:25:1','OVERSTOCK','MEDIUM','Non-Stick Pan is overstocked','Inventory at RetailIQ Delhi is significantly above the reorder level.','Non-Stick Pan','RetailIQ Delhi',45,10,NULL,'2026-11-24 07:27:42',0,NULL),(27,'OVERSTOCK:23:1','OVERSTOCK','MEDIUM','Dumbbell Set is overstocked','Inventory at RetailIQ Delhi is significantly above the reorder level.','Dumbbell Set','RetailIQ Delhi',43,8,NULL,'2026-11-24 07:27:42',0,NULL),(28,'OVERSTOCK:21:1','OVERSTOCK','MEDIUM','Bookshelf is overstocked','Inventory at RetailIQ Delhi is significantly above the reorder level.','Bookshelf','RetailIQ Delhi',41,4,NULL,'2026-11-24 07:27:42',0,NULL),(29,'OVERSTOCK:8:1','OVERSTOCK','MEDIUM','Air Fryer is overstocked','Inventory at RetailIQ Delhi is significantly above the reorder level.','Air Fryer','RetailIQ Delhi',28,6,NULL,'2026-11-24 07:27:42',0,NULL);
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-03 10:49:26
