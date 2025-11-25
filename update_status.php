<?php
header('Content-Type: application/json');
include 'db_connect.php';

$response = ["success" => false, "message" => ""];

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    // Get and sanitize POST data
    $requestId = $conn->real_escape_string($_POST['requestId'] ?? '');
    $newStatus = $conn->real_escape_string($_POST['newStatus'] ?? '');
    
    if (!$requestId || !$newStatus) {
        $response["message"] = "Missing Request ID or New Status.";
        echo json_encode($response);
        $conn->close();
        exit;
    }

    // Update the status in the database
    $sql = "UPDATE requests 
            SET status = '$newStatus' 
            WHERE id = '$requestId'";

    if ($conn->query($sql) === TRUE) {
        $response["success"] = true;
        $response["message"] = "Task #{$requestId} status updated to: {$newStatus}";
    } else {
        $response["message"] = "Error updating status: " . $conn->error;
    }

} else {
    $response["message"] = "Invalid request method.";
}

echo json_encode($response);
$conn->close();
?>