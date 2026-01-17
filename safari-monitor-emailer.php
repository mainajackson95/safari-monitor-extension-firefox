<?php
/**
 * Safari Monitor Email Gateway
 * 
 * This script receives notification data from the Safari Monitor extension
 * and sends it via email to specified recipients.
 * 
 * SETUP INSTRUCTIONS:
 * 1. Upload this file to your website
 * 2. Set your recipient email addresses below
 * 3. Make sure your hosting supports PHP mail() function
 * 4. Update the extension settings with this script's URL
 */

// ============================================
// CONFIGURATION - UPDATE THESE
// ============================================

// Recipient email addresses
$recipient1 = 'dumambakhairudin2025@gmail.com';
$recipient2 = 'kajackpiper@gmail.com';

// From email (should be from your domain for better deliverability)
$from_email = 'noreply@yourdomain.com'; // Change this to noreply@yourdomain.com
$from_name = 'Safari Monitor';

// Security: Add a secret key to prevent unauthorized access
$secret_key = 'your_secret_key_here'; // Change this to a random string

// ============================================
// SCRIPT - NO NEED TO EDIT BELOW
// ============================================

// Set headers for CORS (allow extension to call this script)
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json');

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Only accept POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

// Get JSON data from request
$json = file_get_contents('php://input');
$data = json_decode($json, true);

// Validate secret key
if (!isset($data['secret']) || $data['secret'] !== $secret_key) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Unauthorized']);
    exit;
}

// Validate required fields
if (!isset($data['subject']) || !isset($data['message'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Missing subject or message']);
    exit;
}

$subject = $data['subject'];
$message = $data['message'];

// Prepare email headers
$headers = "From: $from_name <$from_email>\r\n";
$headers .= "Reply-To: $from_email\r\n";
$headers .= "Content-Type: text/plain; charset=UTF-8\r\n";
$headers .= "X-Mailer: Safari Monitor Extension\r\n";

// Send to both recipients
$success_count = 0;
$errors = [];

// Send to recipient 1
if (!empty($recipient1)) {
    if (mail($recipient1, $subject, $message, $headers)) {
        $success_count++;
    } else {
        $errors[] = "Failed to send to $recipient1";
    }
}

// Send to recipient 2
if (!empty($recipient2)) {
    if (mail($recipient2, $subject, $message, $headers)) {
        $success_count++;
    } else {
        $errors[] = "Failed to send to $recipient2";
    }
}

// Log the request (optional - remove if you don't want logs)
$log_entry = date('Y-m-d H:i:s') . " - Sent to $success_count recipient(s)\n";
@file_put_contents('safari-monitor-email.log', $log_entry, FILE_APPEND);

// Return response
if ($success_count > 0) {
    http_response_code(200);
    echo json_encode([
        'success' => true,
        'message' => "Email sent to $success_count recipient(s)",
        'errors' => $errors
    ]);
} else {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Failed to send emails',
        'details' => $errors
    ]);
}
?>
