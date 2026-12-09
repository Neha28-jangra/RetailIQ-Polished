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
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `product_id` int NOT NULL AUTO_INCREMENT,
  `product_name` varchar(150) NOT NULL,
  `category_id` int NOT NULL,
  `supplier_id` int NOT NULL,
  `purchase_price` decimal(10,2) NOT NULL,
  `selling_price` decimal(10,2) NOT NULL,
  `reorder_level` int NOT NULL,
  `lead_time_days` int NOT NULL,
  `shelf_life_days` int DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'Active',
  PRIMARY KEY (`product_id`),
  KEY `fk_product_category` (`category_id`),
  KEY `fk_product_supplier` (`supplier_id`),
  CONSTRAINT `fk_product_category` FOREIGN KEY (`category_id`) REFERENCES `category` (`category_id`),
  CONSTRAINT `fk_product_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`supplier_id`)
) ENGINE=InnoDB AUTO_INCREMENT=32 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (1,'Wireless Mouse',1,1,450.00,799.00,15,4,NULL,'Active'),(2,'Mechanical Keyboard',1,1,1200.00,1999.00,10,4,NULL,'Active'),(3,'Bluetooth Speaker',1,2,1800.00,2999.00,8,5,NULL,'Active'),(4,'USB-C Charger',1,2,500.00,899.00,12,5,NULL,'Active'),(5,'Power Bank 10000mAh',1,2,900.00,1499.00,10,5,NULL,'Active'),(6,'Mixer Grinder',2,4,2200.00,3499.00,8,6,NULL,'Active'),(7,'Electric Kettle',2,4,1100.00,1799.00,10,6,NULL,'Active'),(8,'Air Fryer',2,4,2800.00,4299.00,6,7,NULL,'Active'),(9,'Basmati Rice 5kg',3,3,450.00,599.00,20,2,180,'Active'),(10,'Cooking Oil 1L',3,3,110.00,145.00,25,2,270,'Active'),(11,'Wheat Flour 5kg',3,3,220.00,299.00,20,2,180,'Active'),(12,'Green Tea 250g',3,3,180.00,249.00,15,2,365,'Active'),(13,'Face Wash',4,8,180.00,299.00,15,7,365,'Active'),(14,'Shampoo 650ml',4,8,250.00,399.00,15,7,365,'Active'),(15,'Body Lotion',4,8,220.00,349.00,12,7,365,'Active'),(16,'Notebook A4',5,5,45.00,75.00,30,3,NULL,'Active'),(17,'Ball Pen Pack',5,5,60.00,99.00,25,3,NULL,'Active'),(18,'Desk Organizer',5,5,150.00,249.00,15,3,NULL,'Active'),(19,'Office Chair',6,6,4500.00,6999.00,5,8,NULL,'Active'),(20,'Study Table',6,6,3500.00,5499.00,5,8,NULL,'Active'),(21,'Bookshelf',6,6,2800.00,4499.00,4,8,NULL,'Active'),(22,'Yoga Mat',7,7,350.00,599.00,15,5,NULL,'Active'),(23,'Dumbbell Set',7,7,1200.00,1999.00,8,5,NULL,'Active'),(24,'Skipping Rope',7,7,150.00,249.00,20,5,NULL,'Active'),(25,'Non-Stick Pan',8,4,700.00,1099.00,10,6,NULL,'Active'),(26,'Dinner Set',8,4,1500.00,2499.00,6,6,NULL,'Active'),(27,'Water Bottle',8,4,250.00,399.00,15,6,NULL,'Active'),(28,'Casual T-Shirt',9,8,350.00,699.00,15,7,NULL,'Active'),(29,'Denim Jeans',9,8,900.00,1599.00,10,7,NULL,'Active'),(30,'Baseball Cap',10,8,200.00,399.00,12,7,NULL,'Active'),(31,'laptop',1,5,56000.00,70000.00,19,4,365,'Active');
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-03 10:49:28
