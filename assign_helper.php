<?php
header('Content-Type: application/json');
include 'db_connect.php';

$response = ["success" => false, "message" => ""];

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    // Get and sanitize POST data
    $requestId = $conn->real_escape_string($_POST['requestId'] ?? '');
    $assigneeName = $conn->real_escape_string($_POST['assigneeName'] ?? '');
    
    if (!$requestId || !$assigneeName) {
        $response["message"] = "Missing Request ID or Assignee Name.";
        echo json_encode($response);
        $conn->close();
        exit;
    }

    // Check current status
    $status_check_sql = "SELECT status FROM requests WHERE id = '$requestId'";
    $result = $conn->query($status_check_sql);
    
    if ($result && $row = $result->fetch_assoc()) {
        $current_status = $row['status'];
        
        // Determine new status: change from 'New' to 'Assigned', otherwise keep status
        $new_status = ($current_status === 'New') ? 'Assigned' : $current_status;

        // Update the request in the database
        $sql = "UPDATE requests 
                SET assignedTo = '$assigneeName', status = '$new_status' 
                WHERE id = '$requestId'";

        if ($conn->query($sql) === TRUE) {
            $response["success"] = true;
            $response["message"] = "Request #{$requestId} successfully assigned to {$assigneeName} and status updated to {$new_status}!";
        } else {
            $response["message"] = "Error updating record: " . $conn->error;
        }
    } else {
        $response["message"] = "Request not found.";
    }

} else {
    $response["message"] = "Invalid request method.";
}

echo json_encode($response);
$conn->close();
?>