-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 24, 2026 at 06:25 AM
-- Server version: 8.0.44
-- PHP Version: 8.5.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `myapp`
--

-- --------------------------------------------------------

--
-- Table structure for table `company`
--

CREATE TABLE `company` (
  `id` int NOT NULL,
  `company_name` varchar(255) NOT NULL,
  `trade_name` varchar(255) DEFAULT NULL,
  `gstin` varchar(15) DEFAULT NULL,
  `pan` varchar(10) DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `website` varchar(255) DEFAULT NULL,
  `address_line1` varchar(255) DEFAULT NULL,
  `address_line2` varchar(255) DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `state_code` varchar(2) DEFAULT NULL,
  `pincode` varchar(10) DEFAULT NULL,
  `country` varchar(100) DEFAULT 'India',
  `logo_path` varchar(500) DEFAULT NULL,
  `bank_name` varchar(150) DEFAULT NULL,
  `bank_account_name` varchar(255) DEFAULT NULL,
  `bank_account_number` varchar(50) DEFAULT NULL,
  `bank_ifsc` varchar(11) DEFAULT NULL,
  `authorised_signatory` varchar(255) DEFAULT NULL,
  `invoice_footer` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `company`
--

INSERT INTO `company` (`id`, `company_name`, `trade_name`, `gstin`, `pan`, `email`, `phone`, `website`, `address_line1`, `address_line2`, `city`, `state`, `state_code`, `pincode`, `country`, `logo_path`, `bank_name`, `bank_account_name`, `bank_account_number`, `bank_ifsc`, `authorised_signatory`, `invoice_footer`, `created_at`, `updated_at`) VALUES
(1, 'Test PVT', NULL, NULL, NULL, NULL, NULL, NULL, 'CBE', NULL, 'CBE', 'Tamil Nadu', '33', '642109', 'India', '/uploads/company/company-logo-1793798351361.png', NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-03 12:31:38', '2026-11-16 08:19:32');

-- --------------------------------------------------------

--
-- Table structure for table `customers`
--

CREATE TABLE `customers` (
  `id` bigint UNSIGNED NOT NULL,
  `customer_code` varchar(30) NOT NULL,
  `name` varchar(150) NOT NULL,
  `company_name` varchar(200) DEFAULT NULL,
  `phone_1` varchar(15) DEFAULT NULL,
  `phone_2` varchar(15) DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `address_line_1` varchar(255) DEFAULT NULL,
  `address_line_2` varchar(255) DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `state_code` varchar(2) DEFAULT NULL,
  `zipcode` varchar(10) DEFAULT NULL,
  `country` varchar(100) DEFAULT NULL,
  `tax_number` varchar(50) DEFAULT NULL,
  `tax_number_type` varchar(30) DEFAULT NULL,
  `credit_limit` decimal(15,2) NOT NULL DEFAULT '0.00',
  `opening_balance` decimal(15,2) NOT NULL DEFAULT '0.00',
  `status` enum('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `customers`
--

INSERT INTO `customers` (`id`, `customer_code`, `name`, `company_name`, `phone_1`, `phone_2`, `email`, `address_line_1`, `address_line_2`, `city`, `state`, `state_code`, `zipcode`, `country`, `tax_number`, `tax_number_type`, `credit_limit`, `opening_balance`, `status`, `created_at`, `updated_at`) VALUES
(2, 'asa12', 'asa', 'sas', '9876543210', NULL, 'asa12@gmauil.com', 'sas', 'asas', 'asa', 'Tamil Nadu', NULL, '121212', 'India', 'qwq', NULL, 1250.00, 0.00, 'ACTIVE', '2026-10-30 05:51:39', '2026-11-03 14:31:29'),
(6, 'test 2', 'aas', 'asasa', '9790696480', '', 'rrr@gmail.com', 'ssd', 'ds', 's', 'Tamil Nadu', NULL, '100001', 'India', '43434', '', 0.00, 0.00, 'ACTIVE', '2026-10-31 08:13:39', '2026-10-31 08:13:39'),
(7, 'test 3', 'ds', 'sd', '9876543210', NULL, NULL, 'sd', 'dsd', 'ddf', 'Tamil Nadu', NULL, '121212', 'India', 'sds', NULL, 0.00, 0.00, 'INACTIVE', '2026-10-31 09:17:54', '2026-11-03 14:31:34'),
(8, 'test 4', 'dsd', 'sdsd', '9876541230', '9876542365', 'sda@asa.com', 'asas', 'asas', 'd', 'Tamil Nadu', NULL, '121245', 'India', 'sd', NULL, 0.00, 0.00, 'INACTIVE', '2026-10-31 10:06:04', '2026-11-09 07:38:00'),
(9, 'Test 6', 'sas', 'ass', '9876541230', '', '', 'asds', 'dsd', 'cbe', 'Tamil Nadu', NULL, '100201', 'India', '121221', '', 0.00, 0.00, 'ACTIVE', '2026-11-09 07:39:08', '2026-11-09 07:39:08'),
(10, 'Test 7', 'test 7', 'sds', '9876543210', NULL, 'gunasekaran.w2ds@gmail.com', 'asa', 'asas', 'asa', 'Kerala', '32', '122222', 'India', '12121212', NULL, 0.00, 0.00, 'ACTIVE', '2026-11-16 07:19:01', '2026-12-04 17:32:41'),
(11, 'Test 8', 'Test 8', 'ss', '8796543210', NULL, 'gunasekaran.w2ds@gmail.com', 'asas', 'asas', 'asa', 'Tamil Nadu', '33', '642109', 'India', '12121212', '12121212', 0.00, 0.00, 'ACTIVE', '2026-11-16 07:37:04', '2026-12-02 12:20:08');

-- --------------------------------------------------------

--
-- Table structure for table `customer_payments`
--

CREATE TABLE `customer_payments` (
  `id` bigint UNSIGNED NOT NULL,
  `payment_no` varchar(50) NOT NULL,
  `customer_id` bigint UNSIGNED NOT NULL,
  `payment_date` date NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `payment_method` enum('CASH','BANK','UPI','CARD','CHEQUE','OTHER') NOT NULL,
  `reference_no` varchar(100) DEFAULT NULL,
  `notes` text,
  `created_by` bigint UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `customer_payments`
--

INSERT INTO `customer_payments` (`id`, `payment_no`, `customer_id`, `payment_date`, `amount`, `payment_method`, `reference_no`, `notes`, `created_by`, `created_at`) VALUES
(1, 'PAY-000001', 11, '2026-12-03', 30.68, 'CASH', NULL, NULL, 1, '2026-12-03 09:54:01'),
(2, 'PAY-000002', 11, '2026-12-03', 50.00, 'CASH', NULL, NULL, 1, '2026-12-03 11:38:01'),
(3, 'PAY-000003', 11, '2026-12-03', 50.00, 'CASH', NULL, NULL, 1, '2026-12-03 11:38:51'),
(4, 'PAY-000004', 11, '2026-12-04', 300.00, 'CASH', NULL, NULL, 1, '2026-12-04 11:11:59'),
(5, 'PAY-000005', 11, '2026-12-04', 10.00, 'BANK', NULL, NULL, 1, '2026-12-04 17:01:53'),
(6, 'PAY-000006', 10, '2026-12-04', 23.00, 'CASH', NULL, NULL, 1, '2026-12-04 17:35:38'),
(7, 'PAY-000007', 10, '2026-12-04', 23.60, 'CASH', NULL, NULL, 1, '2026-12-04 17:36:26');

-- --------------------------------------------------------

--
-- Table structure for table `customer_payment_allocations`
--

CREATE TABLE `customer_payment_allocations` (
  `id` bigint UNSIGNED NOT NULL,
  `payment_id` bigint UNSIGNED NOT NULL,
  `invoice_id` bigint UNSIGNED NOT NULL,
  `amount` decimal(15,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `customer_payment_allocations`
--

INSERT INTO `customer_payment_allocations` (`id`, `payment_id`, `invoice_id`, `amount`) VALUES
(1, 1, 4, 30.68),
(2, 3, 3, 50.00),
(3, 4, 5, 260.00),
(4, 4, 7, 40.00),
(5, 5, 9, 10.00),
(6, 7, 10, 23.60);

-- --------------------------------------------------------

--
-- Table structure for table `document_sequences`
--

CREATE TABLE `document_sequences` (
  `id` bigint UNSIGNED NOT NULL,
  `document_type` varchar(10) NOT NULL,
  `financial_year` varchar(5) NOT NULL,
  `last_number` bigint UNSIGNED NOT NULL DEFAULT '0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `document_sequences`
--

INSERT INTO `document_sequences` (`id`, `document_type`, `financial_year`, `last_number`) VALUES
(1, 'QT', '26-27', 3),
(2, 'QT', '27-28', 1),
(5, 'IN', '26-27', 1),
(6, 'INV', '26-27', 1);

-- --------------------------------------------------------

--
-- Table structure for table `invoices`
--

CREATE TABLE `invoices` (
  `id` bigint UNSIGNED NOT NULL,
  `invoice_no` varchar(50) NOT NULL,
  `customer_id` bigint UNSIGNED NOT NULL,
  `quotation_id` bigint UNSIGNED DEFAULT NULL,
  `proforma_invoice_id` bigint UNSIGNED DEFAULT NULL,
  `invoice_date` date NOT NULL,
  `due_date` date DEFAULT NULL,
  `subtotal` decimal(15,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `cgst_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
  `sgst_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
  `igst_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
  `cgst_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `sgst_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `igst_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `status` enum('DRAFT','UNPAID','PARTIALLY_PAID','PAID','OVERDUE','CANCELLED') NOT NULL DEFAULT 'DRAFT',
  `notes` text,
  `created_by` bigint UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `invoices`
--

INSERT INTO `invoices` (`id`, `invoice_no`, `customer_id`, `quotation_id`, `proforma_invoice_id`, `invoice_date`, `due_date`, `subtotal`, `discount_amount`, `tax_amount`, `cgst_rate`, `sgst_rate`, `igst_rate`, `cgst_amount`, `sgst_amount`, `igst_amount`, `total_amount`, `status`, `notes`, `created_by`, `created_at`, `updated_at`) VALUES
(3, 'INV-00001', 11, 2, NULL, '2026-11-27', NULL, 50.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 50.00, 'PAID', 'Testing', 1, '2026-11-27 09:42:41', '2026-12-03 11:38:51'),
(4, 'INV-00002', 11, 1, NULL, '2026-11-29', NULL, 26.00, 4.00, 4.68, 9.00, 9.00, 0.00, 2.34, 2.34, 0.00, 30.68, 'PAID', '', 1, '2026-11-29 10:07:59', '2026-12-03 09:54:01'),
(5, 'INV-00003', 11, 3, NULL, '2026-12-03', NULL, 290.00, 10.00, 52.20, 9.00, 9.00, 0.00, 26.10, 26.10, 0.00, 342.20, 'PARTIALLY_PAID', '', 1, '2026-12-03 11:42:49', '2026-12-04 11:11:59'),
(6, 'IN-00001', 11, NULL, NULL, '2026-12-04', NULL, 40.00, 10.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 40.00, 'DRAFT', 'Invoice', 1, '2026-12-04 10:13:49', '2026-12-04 10:13:49'),
(7, 'IN-00002', 11, NULL, NULL, '2026-12-04', NULL, 40.00, 10.00, 7.20, 9.00, 9.00, 0.00, 3.60, 3.60, 0.00, 47.20, 'PARTIALLY_PAID', 'sample direct invoice', 1, '2026-12-04 11:10:16', '2026-12-04 11:11:59'),
(8, 'INV-00004', 11, 5, NULL, '2026-12-04', NULL, 30.00, 0.00, 5.40, 9.00, 9.00, 0.00, 2.70, 2.70, 0.00, 35.40, 'UNPAID', '', 1, '2026-12-04 11:28:20', '2026-12-18 08:39:51'),
(9, 'INV-00005', 11, 6, NULL, '2026-12-04', NULL, 15.00, 5.00, 2.70, 9.00, 9.00, 0.00, 1.35, 1.35, 0.00, 17.70, 'PARTIALLY_PAID', '', 1, '2026-12-04 16:59:51', '2026-12-04 17:01:53'),
(10, 'INV-00006', 10, 7, NULL, '2026-12-04', NULL, 20.00, 0.00, 3.60, 0.00, 0.00, 18.00, 0.00, 0.00, 3.60, 23.60, 'PAID', '', 1, '2026-12-04 17:34:09', '2026-12-04 17:36:26'),
(11, 'IN-00003', 11, NULL, NULL, '2026-12-04', NULL, 30.00, 0.00, 5.40, 9.00, 9.00, 0.00, 2.70, 2.70, 0.00, 35.40, 'UNPAID', '', 1, '2026-12-04 17:39:55', '2026-12-17 15:35:52'),
(12, 'IN-26-27-00001', 11, NULL, NULL, '2026-12-22', NULL, 20.00, 0.00, 3.60, 9.00, 9.00, 0.00, 1.80, 1.80, 0.00, 23.60, 'DRAFT', 'Sample Direct invoice', 1, '2026-12-22 15:04:24', '2026-12-22 15:04:24'),
(13, 'INV-26-27-00001', 11, 11, NULL, '2026-12-22', NULL, 30.00, 0.00, 5.40, 9.00, 9.00, 0.00, 2.70, 2.70, 0.00, 35.40, 'DRAFT', 'Sample', 1, '2026-12-22 15:04:42', '2026-12-22 15:04:42');

-- --------------------------------------------------------

--
-- Table structure for table `invoice_items`
--

CREATE TABLE `invoice_items` (
  `id` bigint UNSIGNED NOT NULL,
  `invoice_id` bigint UNSIGNED NOT NULL,
  `product_id` bigint UNSIGNED DEFAULT NULL,
  `description` varchar(500) NOT NULL,
  `quantity` decimal(15,3) NOT NULL,
  `unit` varchar(50) DEFAULT NULL,
  `unit_price` decimal(15,2) NOT NULL,
  `discount_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `tax_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(15,2) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `invoice_items`
--

INSERT INTO `invoice_items` (`id`, `invoice_id`, `product_id`, `description`, `quantity`, `unit`, `unit_price`, `discount_amount`, `tax_rate`, `tax_amount`, `total_amount`, `created_at`) VALUES
(3, 3, 2, 'PROD 2', 1.000, 'PCS', 30.00, 0.00, 0.00, 0.00, 30.00, '2026-11-27 09:42:41'),
(4, 3, 3, 'Ramesh', 1.000, 'PCS', 20.00, 0.00, 0.00, 0.00, 20.00, '2026-11-27 09:42:41'),
(5, 4, 2, 'PROD 2', 2.000, 'PCS', 10.00, 2.00, 0.00, 0.00, 18.00, '2026-11-29 10:07:59'),
(6, 4, 1, 'P1', 1.000, 'PCS', 10.00, 2.00, 0.00, 0.00, 8.00, '2026-11-29 10:07:59'),
(7, 5, 2, 'PROD 2', 10.000, 'PCS', 30.00, 10.00, 0.00, 0.00, 290.00, '2026-12-03 11:42:49'),
(8, 6, 3, 'Sample', 1.000, 'PCS', 20.00, 0.00, 0.00, 0.00, 20.00, '2026-12-04 10:13:49'),
(9, 6, 2, 'Testing', 1.000, 'PCS', 30.00, 10.00, 0.00, 0.00, 20.00, '2026-12-04 10:13:49'),
(10, 7, 3, 'Sample', 1.000, 'PCS', 20.00, 10.00, 18.00, 1.80, 10.00, '2026-12-04 11:10:16'),
(11, 7, 2, 'Testing', 1.000, 'PCS', 30.00, 0.00, 18.00, 5.40, 30.00, '2026-12-04 11:10:16'),
(12, 8, 2, 'PROD 2', 1.000, 'PCS', 30.00, 0.00, 0.00, 0.00, 30.00, '2026-12-04 11:28:20'),
(13, 9, 3, 'Ramesh', 1.000, 'PCS', 20.00, 5.00, 0.00, 0.00, 15.00, '2026-12-04 16:59:51'),
(14, 10, 3, 'Ramesh', 1.000, 'PCS', 20.00, 0.00, 0.00, 0.00, 20.00, '2026-12-04 17:34:09'),
(15, 11, 2, 'Testing', 1.000, 'PCS', 30.00, 0.00, 18.00, 5.40, 30.00, '2026-12-04 17:39:55'),
(16, 12, 3, 'Sample', 1.000, 'PCS', 20.00, 0.00, 18.00, 3.60, 20.00, '2026-12-22 15:04:24'),
(17, 13, 2, 'PROD 2', 1.000, 'PCS', 30.00, 0.00, 0.00, 0.00, 30.00, '2026-12-22 15:04:42');

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

CREATE TABLE `products` (
  `id` bigint UNSIGNED NOT NULL,
  `sku` varchar(15) NOT NULL,
  `name` varchar(200) NOT NULL,
  `description` text,
  `unit` varchar(10) NOT NULL DEFAULT 'PCS',
  `purchase_price` decimal(15,2) NOT NULL DEFAULT '0.00',
  `selling_price` decimal(15,2) NOT NULL DEFAULT '0.00',
  `tax_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
  `stock_quantity` decimal(15,3) NOT NULL DEFAULT '0.000',
  `minimum_stock` decimal(15,3) NOT NULL DEFAULT '0.000',
  `status` enum('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`id`, `sku`, `name`, `description`, `unit`, `purchase_price`, `selling_price`, `tax_rate`, `stock_quantity`, `minimum_stock`, `status`, `created_at`, `updated_at`) VALUES
(1, 'PRO1', 'P1', 'Sample', 'PCS', 0.00, 0.00, 0.00, 0.000, 0.000, 'ACTIVE', '2026-11-02 11:15:11', '2026-11-02 11:26:41'),
(2, 'PRO2', 'PROD 2', 'Testing', 'PCS', 0.00, 30.00, 0.00, 0.000, 0.000, 'ACTIVE', '2026-11-02 11:34:12', '2026-11-16 09:38:16'),
(3, 'PRO3', 'Ramesh', 'Sample', 'PCS', 0.00, 20.00, 9.00, 0.000, 0.000, 'ACTIVE', '2026-11-09 07:41:01', '2026-12-04 10:20:17');

-- --------------------------------------------------------

--
-- Table structure for table `proforma_invoices`
--

CREATE TABLE `proforma_invoices` (
  `id` bigint UNSIGNED NOT NULL,
  `proforma_no` varchar(50) NOT NULL,
  `customer_id` bigint UNSIGNED NOT NULL,
  `quotation_id` bigint UNSIGNED DEFAULT NULL,
  `proforma_date` date NOT NULL,
  `subtotal` decimal(15,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `status` enum('DRAFT','ISSUED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
  `notes` text,
  `created_by` bigint UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `proforma_invoice_items`
--

CREATE TABLE `proforma_invoice_items` (
  `id` bigint UNSIGNED NOT NULL,
  `proforma_invoice_id` bigint UNSIGNED NOT NULL,
  `product_id` bigint UNSIGNED DEFAULT NULL,
  `description` varchar(500) NOT NULL,
  `quantity` decimal(15,3) NOT NULL,
  `unit_price` decimal(15,2) NOT NULL,
  `discount_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `tax_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `amount` decimal(15,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `purchase_bills`
--

CREATE TABLE `purchase_bills` (
  `id` bigint UNSIGNED NOT NULL,
  `bill_no` varchar(50) NOT NULL,
  `supplier_id` bigint UNSIGNED NOT NULL,
  `bill_date` date NOT NULL,
  `due_date` date DEFAULT NULL,
  `subtotal` decimal(15,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `status` enum('UNPAID','PARTIALLY_PAID','PAID','OVERDUE','CANCELLED') NOT NULL DEFAULT 'UNPAID',
  `notes` text,
  `created_by` bigint UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `purchase_bill_items`
--

CREATE TABLE `purchase_bill_items` (
  `id` bigint UNSIGNED NOT NULL,
  `purchase_bill_id` bigint UNSIGNED NOT NULL,
  `product_id` bigint UNSIGNED DEFAULT NULL,
  `description` varchar(500) NOT NULL,
  `quantity` decimal(15,3) NOT NULL,
  `unit_price` decimal(15,2) NOT NULL,
  `discount_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `tax_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `amount` decimal(15,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `quotations`
--

CREATE TABLE `quotations` (
  `id` bigint UNSIGNED NOT NULL,
  `quotation_no` varchar(50) NOT NULL,
  `customer_id` bigint UNSIGNED NOT NULL,
  `quotation_date` date NOT NULL,
  `valid_until` date DEFAULT NULL,
  `revision_no` int UNSIGNED NOT NULL DEFAULT '0',
  `root_quotation_id` bigint UNSIGNED DEFAULT NULL,
  `subtotal` decimal(15,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `cgst_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
  `sgst_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
  `igst_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
  `cgst_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `sgst_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `igst_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `status` enum('DRAFT','SENT','ACCEPTED','REJECTED','EXPIRED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
  `notes` text,
  `revision_reason` varchar(255) DEFAULT NULL,
  `created_by` bigint UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `quotations`
--

INSERT INTO `quotations` (`id`, `quotation_no`, `customer_id`, `quotation_date`, `valid_until`, `revision_no`, `root_quotation_id`, `subtotal`, `discount_amount`, `tax_amount`, `cgst_rate`, `sgst_rate`, `igst_rate`, `cgst_amount`, `sgst_amount`, `igst_amount`, `total_amount`, `status`, `notes`, `revision_reason`, `created_by`, `created_at`, `updated_at`) VALUES
(1, 'QT-00001', 11, '2026-11-15', NULL, 0, NULL, 26.00, 4.00, 4.68, 9.00, 9.00, 0.00, 2.34, 2.34, 0.00, 30.68, 'ACCEPTED', 'Sample', NULL, 1, '2026-11-16 09:37:09', '2026-11-29 10:07:44'),
(2, 'QT-00002', 11, '2026-11-16', NULL, 0, NULL, 50.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 50.00, 'ACCEPTED', NULL, NULL, 1, '2026-11-16 09:39:07', '2026-11-18 06:45:13'),
(3, 'QT-00003', 11, '2026-12-03', NULL, 0, NULL, 290.00, 10.00, 52.20, 9.00, 9.00, 0.00, 26.10, 26.10, 0.00, 342.20, 'ACCEPTED', NULL, NULL, 1, '2026-12-03 11:39:55', '2026-12-03 11:40:11'),
(4, 'QT-00004', 11, '2026-12-04', NULL, 0, NULL, 20.00, 0.00, 3.60, 9.00, 9.00, 0.00, 1.80, 1.80, 0.00, 23.60, 'DRAFT', 'sample note', NULL, 1, '2026-12-04 10:21:34', '2026-12-04 10:21:34'),
(5, 'QT-00005', 11, '2026-12-04', NULL, 0, NULL, 30.00, 0.00, 5.40, 9.00, 9.00, 0.00, 2.70, 2.70, 0.00, 35.40, 'ACCEPTED', NULL, NULL, 1, '2026-12-04 11:27:48', '2026-12-04 11:28:07'),
(6, 'QT-00006', 11, '2026-12-04', NULL, 0, NULL, 15.00, 5.00, 2.70, 9.00, 9.00, 0.00, 1.35, 1.35, 0.00, 17.70, 'ACCEPTED', NULL, NULL, 1, '2026-12-04 16:58:17', '2026-12-04 16:59:03'),
(7, 'QT-00007', 10, '2026-12-04', NULL, 0, NULL, 20.00, 0.00, 3.60, 0.00, 0.00, 18.00, 0.00, 0.00, 3.60, 23.60, 'ACCEPTED', NULL, NULL, 1, '2026-12-04 17:33:28', '2026-12-04 17:33:44'),
(8, 'QT-26-27-00001', 11, '2026-12-08', NULL, 0, NULL, 20.00, 0.00, 3.60, 9.00, 9.00, 0.00, 1.80, 1.80, 0.00, 23.60, 'DRAFT', 'no changes', NULL, 1, '2026-12-08 12:06:23', '2026-12-08 12:06:23'),
(9, 'QT-27-28-00001', 11, '2027-04-01', NULL, 0, NULL, 30.00, 0.00, 5.40, 9.00, 9.00, 0.00, 2.70, 2.70, 0.00, 35.40, 'DRAFT', 'financial year 27-28', NULL, 1, '2026-12-08 12:20:59', '2026-12-08 12:20:59'),
(10, 'QT-26-27-00002', 11, '2026-12-08', NULL, 0, NULL, 20.00, 0.00, 3.60, 9.00, 9.00, 0.00, 1.80, 1.80, 0.00, 23.60, 'DRAFT', '26-27', NULL, 1, '2026-12-08 12:21:24', '2026-12-08 12:21:24'),
(11, 'QT-26-27-00003', 11, '2026-12-17', NULL, 0, NULL, 30.00, 0.00, 5.40, 9.00, 9.00, 0.00, 2.70, 2.70, 0.00, 35.40, 'ACCEPTED', NULL, NULL, 1, '2026-12-17 15:42:24', '2026-12-18 08:44:12');

-- --------------------------------------------------------

--
-- Table structure for table `quotation_items`
--

CREATE TABLE `quotation_items` (
  `id` bigint UNSIGNED NOT NULL,
  `quotation_id` bigint UNSIGNED NOT NULL,
  `product_id` bigint UNSIGNED DEFAULT NULL,
  `description` varchar(255) NOT NULL,
  `quantity` decimal(15,3) NOT NULL DEFAULT '1.000',
  `unit` varchar(30) NOT NULL DEFAULT 'PCS',
  `unit_price` decimal(15,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `tax_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `quotation_items`
--

INSERT INTO `quotation_items` (`id`, `quotation_id`, `product_id`, `description`, `quantity`, `unit`, `unit_price`, `discount_amount`, `tax_rate`, `tax_amount`, `total_amount`, `created_at`) VALUES
(3, 2, 2, 'PROD 2', 1.000, 'PCS', 30.00, 0.00, 0.00, 0.00, 30.00, '2026-11-16 09:39:07'),
(4, 2, 3, 'Ramesh', 1.000, 'PCS', 20.00, 0.00, 0.00, 0.00, 20.00, '2026-11-16 09:39:07'),
(5, 1, 2, 'PROD 2', 2.000, 'PCS', 10.00, 2.00, 0.00, 0.00, 18.00, '2026-11-16 10:34:12'),
(6, 1, 1, 'P1', 1.000, 'PCS', 10.00, 2.00, 0.00, 0.00, 8.00, '2026-11-16 10:34:12'),
(7, 3, 2, 'PROD 2', 10.000, 'PCS', 30.00, 10.00, 0.00, 0.00, 290.00, '2026-12-03 11:39:55'),
(8, 4, 3, 'Ramesh', 1.000, 'PCS', 20.00, 0.00, 0.00, 0.00, 20.00, '2026-12-04 10:21:34'),
(9, 5, 2, 'PROD 2', 1.000, 'PCS', 30.00, 0.00, 0.00, 0.00, 30.00, '2026-12-04 11:27:48'),
(10, 6, 3, 'Ramesh', 1.000, 'PCS', 20.00, 5.00, 0.00, 0.00, 15.00, '2026-12-04 16:58:17'),
(11, 7, 3, 'Ramesh', 1.000, 'PCS', 20.00, 0.00, 0.00, 0.00, 20.00, '2026-12-04 17:33:28'),
(12, 8, 3, 'Ramesh', 1.000, 'PCS', 20.00, 0.00, 0.00, 0.00, 20.00, '2026-12-08 12:06:23'),
(13, 9, 2, 'PROD 2', 1.000, 'PCS', 30.00, 0.00, 0.00, 0.00, 30.00, '2026-12-08 12:20:59'),
(14, 10, 3, 'Ramesh', 1.000, 'PCS', 20.00, 0.00, 0.00, 0.00, 20.00, '2026-12-08 12:21:24'),
(15, 11, 2, 'PROD 2', 1.000, 'PCS', 30.00, 0.00, 0.00, 0.00, 30.00, '2026-12-17 15:42:24');

-- --------------------------------------------------------

--
-- Table structure for table `quotation_sequences`
--

CREATE TABLE `quotation_sequences` (
  `id` int NOT NULL,
  `last_number` bigint UNSIGNED NOT NULL DEFAULT '0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `quotation_sequences`
--

INSERT INTO `quotation_sequences` (`id`, `last_number`) VALUES
(1, 11);

-- --------------------------------------------------------

--
-- Table structure for table `stock_movements`
--

CREATE TABLE `stock_movements` (
  `id` bigint UNSIGNED NOT NULL,
  `product_id` bigint UNSIGNED NOT NULL,
  `movement_type` enum('OPENING','PURCHASE','SALE','SALES_RETURN','PURCHASE_RETURN','ADJUSTMENT') NOT NULL,
  `quantity` decimal(15,3) NOT NULL,
  `reference_type` varchar(50) DEFAULT NULL,
  `reference_id` bigint UNSIGNED DEFAULT NULL,
  `notes` text,
  `created_by` bigint UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `suppliers`
--

CREATE TABLE `suppliers` (
  `id` bigint UNSIGNED NOT NULL,
  `supplier_code` varchar(30) NOT NULL,
  `name` varchar(150) NOT NULL,
  `company_name` varchar(200) DEFAULT NULL,
  `phone_1` varchar(30) DEFAULT NULL,
  `phone_2` varchar(30) DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `address_line_1` varchar(255) DEFAULT NULL,
  `address_line_2` varchar(255) DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `zipcode` varchar(20) DEFAULT NULL,
  `country` varchar(100) DEFAULT NULL,
  `tax_number` varchar(50) DEFAULT NULL,
  `tax_number_type` varchar(30) DEFAULT NULL,
  `credit_limit` decimal(15,2) NOT NULL DEFAULT '0.00',
  `status` enum('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supplier_payments`
--

CREATE TABLE `supplier_payments` (
  `id` bigint UNSIGNED NOT NULL,
  `payment_no` varchar(50) NOT NULL,
  `supplier_id` bigint UNSIGNED NOT NULL,
  `payment_date` date NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `payment_method` enum('CASH','BANK','UPI','CARD','CHEQUE','OTHER') NOT NULL,
  `reference_no` varchar(100) DEFAULT NULL,
  `notes` text,
  `created_by` bigint UNSIGNED NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supplier_payment_allocations`
--

CREATE TABLE `supplier_payment_allocations` (
  `id` bigint UNSIGNED NOT NULL,
  `payment_id` bigint UNSIGNED NOT NULL,
  `purchase_bill_id` bigint UNSIGNED NOT NULL,
  `amount` decimal(15,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` bigint UNSIGNED NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('ADMIN','USER') NOT NULL DEFAULT 'USER',
  `status` enum('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `status`, `created_at`, `updated_at`) VALUES
(1, 'test', 'test@gmail.com', '$argon2id$v=19$m=65536,p=4,t=3$EWEQxxoi/4PSfnICcNKgFA$/ppt0byITp+yaBPbYhqRC12BsND0HZ7cdSamtrQnD7U', 'USER', 'ACTIVE', '2026-10-15 11:47:51', '2026-10-15 11:47:51'),
(5, 'test', 'test2@gmail.com', '$argon2id$v=19$m=65536,p=4,t=3$/5aqGBaKqRLagJA0hLMLmw$UpG0WiQHlCLmXygdBvH69t6yquJ8qG6niTh1SwhrHsg', 'USER', 'ACTIVE', '2026-10-15 12:58:08', '2026-10-15 12:58:08'),
(6, 'Gunasekaran Rangasamy', 'gunasekaran.w2ds@gmail.com', '$argon2id$v=19$m=65536,p=4,t=3$qLF5AfisXIm3bK8h+t/kkQ$N7hnUYDBn/Y+Y8KOsGu8MNEjPSHt7WEpimVc+g/ojTQ', 'USER', 'ACTIVE', '2026-10-15 12:58:19', '2026-10-15 12:58:19'),
(8, 'Gunasekaran Rangasamy', 'gunasekaran.w2d2s@gmail.com', '$argon2id$v=19$m=65536,p=4,t=3$CaSg5qltp02yJJU76R6U8w$hcSiIJAgvH+wI3wFibubWD4fZI2/9VeXBd3Nbx2DK3s', 'USER', 'ACTIVE', '2026-10-15 12:58:31', '2026-10-15 12:58:31'),
(10, 'Gunasekaran Rangasamy', 'gunasekaran.w2ds3@gmail.com', '$argon2id$v=19$m=65536,p=4,t=3$/FGsbg0zH49E4E9XF+2fFA$/BwiAuJtePs/DTICjcd/++w0eTZsgswonehk+vYjulc', 'USER', 'ACTIVE', '2026-10-15 14:31:38', '2026-10-15 14:31:38');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `company`
--
ALTER TABLE `company`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `customers`
--
ALTER TABLE `customers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `customer_code` (`customer_code`);

--
-- Indexes for table `customer_payments`
--
ALTER TABLE `customer_payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `payment_no` (`payment_no`),
  ADD KEY `fk_customer_payment_user` (`created_by`),
  ADD KEY `idx_customer_payment_customer` (`customer_id`),
  ADD KEY `idx_customer_payment_date` (`payment_date`),
  ADD KEY `idx_customer_payment_customer_date` (`customer_id`,`payment_date`);

--
-- Indexes for table `customer_payment_allocations`
--
ALTER TABLE `customer_payment_allocations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_payment_invoice` (`payment_id`,`invoice_id`),
  ADD KEY `idx_payment_allocation_invoice` (`invoice_id`);

--
-- Indexes for table `document_sequences`
--
ALTER TABLE `document_sequences`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_document_sequence` (`document_type`,`financial_year`);

--
-- Indexes for table `invoices`
--
ALTER TABLE `invoices`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `invoice_no` (`invoice_no`),
  ADD UNIQUE KEY `unique_invoice_quotation` (`quotation_id`),
  ADD KEY `fk_invoice_proforma` (`proforma_invoice_id`),
  ADD KEY `fk_invoice_user` (`created_by`),
  ADD KEY `idx_invoice_customer` (`customer_id`),
  ADD KEY `idx_invoice_date` (`invoice_date`),
  ADD KEY `idx_invoice_due_date` (`due_date`),
  ADD KEY `idx_invoice_status` (`status`);

--
-- Indexes for table `invoice_items`
--
ALTER TABLE `invoice_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_invoice_item_invoice` (`invoice_id`),
  ADD KEY `idx_invoice_item_product` (`product_id`);

--
-- Indexes for table `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `sku` (`sku`);

--
-- Indexes for table `proforma_invoices`
--
ALTER TABLE `proforma_invoices`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `proforma_no` (`proforma_no`),
  ADD KEY `fk_proforma_quotation` (`quotation_id`),
  ADD KEY `fk_proforma_user` (`created_by`),
  ADD KEY `idx_proforma_customer` (`customer_id`),
  ADD KEY `idx_proforma_date` (`proforma_date`);

--
-- Indexes for table `proforma_invoice_items`
--
ALTER TABLE `proforma_invoice_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_proforma_item_product` (`product_id`),
  ADD KEY `idx_proforma_item_header` (`proforma_invoice_id`);

--
-- Indexes for table `purchase_bills`
--
ALTER TABLE `purchase_bills`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `bill_no` (`bill_no`),
  ADD KEY `fk_purchase_bill_user` (`created_by`),
  ADD KEY `idx_purchase_bill_supplier` (`supplier_id`),
  ADD KEY `idx_purchase_bill_date` (`bill_date`),
  ADD KEY `idx_purchase_bill_due_date` (`due_date`),
  ADD KEY `idx_purchase_bill_status` (`status`);

--
-- Indexes for table `purchase_bill_items`
--
ALTER TABLE `purchase_bill_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_purchase_item_product` (`product_id`),
  ADD KEY `idx_purchase_item_bill` (`purchase_bill_id`);

--
-- Indexes for table `quotations`
--
ALTER TABLE `quotations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `quotation_no` (`quotation_no`),
  ADD KEY `fk_quotation_user` (`created_by`),
  ADD KEY `idx_quotation_customer` (`customer_id`),
  ADD KEY `idx_quotation_date` (`quotation_date`),
  ADD KEY `idx_quotation_status` (`status`),
  ADD KEY `idx_quotation_root` (`root_quotation_id`);

--
-- Indexes for table `quotation_items`
--
ALTER TABLE `quotation_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_quotation_item_quotation` (`quotation_id`),
  ADD KEY `idx_quotation_item_product` (`product_id`);

--
-- Indexes for table `quotation_sequences`
--
ALTER TABLE `quotation_sequences`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `stock_movements`
--
ALTER TABLE `stock_movements`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_stock_user` (`created_by`),
  ADD KEY `idx_stock_product` (`product_id`),
  ADD KEY `idx_stock_reference` (`reference_type`,`reference_id`),
  ADD KEY `idx_stock_date` (`created_at`);

--
-- Indexes for table `suppliers`
--
ALTER TABLE `suppliers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `supplier_code` (`supplier_code`);

--
-- Indexes for table `supplier_payments`
--
ALTER TABLE `supplier_payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `payment_no` (`payment_no`),
  ADD KEY `fk_supplier_payment_user` (`created_by`),
  ADD KEY `idx_supplier_payment_supplier` (`supplier_id`),
  ADD KEY `idx_supplier_payment_date` (`payment_date`);

--
-- Indexes for table `supplier_payment_allocations`
--
ALTER TABLE `supplier_payment_allocations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_supplier_payment_bill` (`payment_id`,`purchase_bill_id`),
  ADD KEY `idx_supplier_allocation_bill` (`purchase_bill_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `company`
--
ALTER TABLE `company`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `customers`
--
ALTER TABLE `customers`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `customer_payments`
--
ALTER TABLE `customer_payments`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `customer_payment_allocations`
--
ALTER TABLE `customer_payment_allocations`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `document_sequences`
--
ALTER TABLE `document_sequences`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `invoices`
--
ALTER TABLE `invoices`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `invoice_items`
--
ALTER TABLE `invoice_items`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- AUTO_INCREMENT for table `products`
--
ALTER TABLE `products`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `proforma_invoices`
--
ALTER TABLE `proforma_invoices`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `proforma_invoice_items`
--
ALTER TABLE `proforma_invoice_items`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `purchase_bills`
--
ALTER TABLE `purchase_bills`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `purchase_bill_items`
--
ALTER TABLE `purchase_bill_items`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `quotations`
--
ALTER TABLE `quotations`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `quotation_items`
--
ALTER TABLE `quotation_items`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `stock_movements`
--
ALTER TABLE `stock_movements`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `suppliers`
--
ALTER TABLE `suppliers`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supplier_payments`
--
ALTER TABLE `supplier_payments`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supplier_payment_allocations`
--
ALTER TABLE `supplier_payment_allocations`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `customer_payments`
--
ALTER TABLE `customer_payments`
  ADD CONSTRAINT `fk_customer_payment_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`),
  ADD CONSTRAINT `fk_customer_payment_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `customer_payment_allocations`
--
ALTER TABLE `customer_payment_allocations`
  ADD CONSTRAINT `fk_payment_allocation_invoice` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`),
  ADD CONSTRAINT `fk_payment_allocation_payment` FOREIGN KEY (`payment_id`) REFERENCES `customer_payments` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `invoices`
--
ALTER TABLE `invoices`
  ADD CONSTRAINT `fk_invoice_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`),
  ADD CONSTRAINT `fk_invoice_proforma` FOREIGN KEY (`proforma_invoice_id`) REFERENCES `proforma_invoices` (`id`),
  ADD CONSTRAINT `fk_invoice_quotation` FOREIGN KEY (`quotation_id`) REFERENCES `quotations` (`id`),
  ADD CONSTRAINT `fk_invoice_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `invoice_items`
--
ALTER TABLE `invoice_items`
  ADD CONSTRAINT `fk_invoice_item_invoice` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_invoice_item_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`);

--
-- Constraints for table `proforma_invoices`
--
ALTER TABLE `proforma_invoices`
  ADD CONSTRAINT `fk_proforma_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`),
  ADD CONSTRAINT `fk_proforma_quotation` FOREIGN KEY (`quotation_id`) REFERENCES `quotations` (`id`),
  ADD CONSTRAINT `fk_proforma_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `proforma_invoice_items`
--
ALTER TABLE `proforma_invoice_items`
  ADD CONSTRAINT `fk_proforma_item_header` FOREIGN KEY (`proforma_invoice_id`) REFERENCES `proforma_invoices` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_proforma_item_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`);

--
-- Constraints for table `purchase_bills`
--
ALTER TABLE `purchase_bills`
  ADD CONSTRAINT `fk_purchase_bill_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`),
  ADD CONSTRAINT `fk_purchase_bill_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `purchase_bill_items`
--
ALTER TABLE `purchase_bill_items`
  ADD CONSTRAINT `fk_purchase_item_bill` FOREIGN KEY (`purchase_bill_id`) REFERENCES `purchase_bills` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_purchase_item_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`);

--
-- Constraints for table `quotations`
--
ALTER TABLE `quotations`
  ADD CONSTRAINT `fk_quotation_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`),
  ADD CONSTRAINT `fk_quotation_root` FOREIGN KEY (`root_quotation_id`) REFERENCES `quotations` (`id`),
  ADD CONSTRAINT `fk_quotation_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `quotation_items`
--
ALTER TABLE `quotation_items`
  ADD CONSTRAINT `fk_quotation_item_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_quotation_item_quotation` FOREIGN KEY (`quotation_id`) REFERENCES `quotations` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `stock_movements`
--
ALTER TABLE `stock_movements`
  ADD CONSTRAINT `fk_stock_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  ADD CONSTRAINT `fk_stock_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `supplier_payments`
--
ALTER TABLE `supplier_payments`
  ADD CONSTRAINT `fk_supplier_payment_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`),
  ADD CONSTRAINT `fk_supplier_payment_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `supplier_payment_allocations`
--
ALTER TABLE `supplier_payment_allocations`
  ADD CONSTRAINT `fk_supplier_allocation_bill` FOREIGN KEY (`purchase_bill_id`) REFERENCES `purchase_bills` (`id`),
  ADD CONSTRAINT `fk_supplier_allocation_payment` FOREIGN KEY (`payment_id`) REFERENCES `supplier_payments` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
