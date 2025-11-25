<?php
header('Content-Type: application/json');
include 'db_connect.php';

// Select all requests, ordered by ID descending (newest first)
$sql = "SELECT * FROM requests ORDER BY id DESC";
$result = $conn->query($sql);

$requests = [];
if ($result->num_rows > 0) {
    while($row = $result->fetch_assoc()) {
        $requests[] = $row;
    }
}

// Output the data as a JSON array
echo json_encode($requests);

$conn->close();
?>