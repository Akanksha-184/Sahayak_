<?php
// Set the content type to JSON
header('Content-Type: application/json');

// Include the database connection file
include 'db_connect.php';

$response = ["success" => false, "message" => ""];

// Check if the request method is POST
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    // Collect and sanitize input data
    // Use the null coalescing operator (??) for safety
    $description = $conn->real_escape_string($_POST['description'] ?? '');
    $location = $conn->real_escape_string($_POST['ward_location'] ?? '');
    $priority = $conn->real_escape_string($_POST['priority'] ?? 'Low');
    $category = $conn->real_escape_string($_POST['category'] ?? '');
    $reportedBy = $conn->real_escape_string($_POST['reported_by'] ?? 'Unknown Staff'); 
    $status = 'New'; 
    $assignedTo = 'Unassigned';

    // Check for essential missing fields
    if (empty($description) || empty($location) || empty($category)) {
        http_response_code(400); // Bad Request
        $response = ["success" => false, "message" => "Missing required report fields."];
        echo json_encode($response);
        $conn->close();
        exit;
    }
    
    // Build the SQL INSERT statement
    $sql = "INSERT INTO requests (description, location, priority, category, assignedTo, status, reportedBy) 
            VALUES ('$description', '$location', '$priority', '$category', '$assignedTo', '$status', '$reportedBy')";

    // Execute the query
    if ($conn->query($sql) === TRUE) {
        $response = [
            "success" => true,
            "message" => "New request created successfully. ID: " . $conn->insert_id
        ];
    } else {
        // *** MODIFIED ERROR REPORTING FOR DEBUGGING ***
        // Set the HTTP response code to 500 (Internal Server Error)
        http_response_code(500); 
        $response = [
            "success" => false,
            "message" => "Database error: " . $conn->error,
            "failed_query" => $sql // Include the failing query
        ];
    }
} else {
    // Handle non-POST requests
    http_response_code(405); // Method Not Allowed
    $response = ["success" => false, "message" => "Invalid request method."];
}

echo json_encode($response);
$conn->close();
?>