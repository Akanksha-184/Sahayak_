<?php
// Report all errors for easier debugging
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

// --- Database Connection Details ---
$servername = "localhost";
$username = "root"; 
$password = "";     // IMPORTANT: This is the default XAMPP password. If you set one, use it here.
$dbname = "sahayak_db"; 

// Create connection
$conn = new mysqli($servername, $username, $password, $dbname);

// Check connection
if ($conn->connect_error) {
    // Stop execution and show error if connection fails
    die("Connection failed: " . $conn->connect_error);
}

// Ensure proper character set
$conn->set_charset("utf8mb4");
?>