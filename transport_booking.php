<?php
// Transport booking stub — demo only
// Accepts JSON { bookingId, transportType }
header('Content-Type: application/json');
$raw = file_get_contents('php://input');
if (!$raw) {
    echo json_encode(['status'=>'error','message'=>'No data']);
    http_response_code(400);
    exit;
}
$data = json_decode($raw, true);
if (!$data || !isset($data['bookingId']) || !isset($data['transportType'])) {
    echo json_encode(['status'=>'error','message'=>'Invalid request']);
    http_response_code(400);
    exit;
}

$bookingId = $data['bookingId'];
$transportType = $data['transportType'];

// In production, call the transport provider's API here with credentials.
// For demo, we log the request and store it in a JSON file.
$record = [
    'bookingId' => $bookingId,
    'transportType' => $transportType,
    'provider' => 'God is Good Motors (demo)',
    'status' => 'requested',
    'requested_at' => date('Y-m-d H:i:s')
];

$file = __DIR__ . '/../../transport_requests.json';
$existing = json_decode(@file_get_contents($file) ?: '[]', true);
$existing[] = $record;
file_put_contents($file, json_encode($existing, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));

// Return success
echo json_encode(['status'=>'ok','message'=>'Transport requested','record'=>$record]);
