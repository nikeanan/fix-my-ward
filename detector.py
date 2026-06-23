import os
import cv2
import time
import base64
import random
import requests
from datetime import datetime
from ultralytics import YOLO

def map_class_to_category(class_name):
    """
    Map COCO dataset classes to the dashboard categories:
    roads, garbage, water, electricity, construction, other
    """
    name = class_name.lower()
    
    # Class group mappings
    roads_classes = {
        'car', 'truck', 'bus', 'motorcycle', 'bicycle', 'stop sign', 
        'traffic light', 'bench', 'fire hydrant'
    }
    garbage_classes = {
        'bottle', 'cup', 'fork', 'knife', 'spoon', 'bowl', 'banana', 
        'apple', 'sandwich', 'orange', 'broccoli', 'carrot', 'hot dog', 
        'pizza', 'donut', 'cake'
    }
    
    if name in roads_classes:
        return 'roads'
    elif name in garbage_classes:
        return 'garbage'
    else:
        return 'other'

def main():
    # Setup directory for saving snapshots
    output_dir = "evidence_snapshots"
    os.makedirs(output_dir, exist_ok=True)

    print("Initializing YOLOv8 model locally...")
    # Load the base YOLOv8 nano model (downloads locally if not present)
    model = YOLO("yolov8n.pt")

    # Set up OpenCV to access webcam (index 0 is standard default built-in camera)
    print("Opening video feed...")
    cap = cv2.VideoCapture(0)

    if not cap.isOpened():
        print("Error: Could not open default video camera. Please check camera connections.")
        return

    # Configuration params
    CONFIDENCE_THRESHOLD = 0.60
    COOLDOWN_SECONDS = 8.0
    last_snapshot_time = 0.0

    # API Endpoint configuration
    API_URL = "http://localhost:3000/api/reports"

    print("YOLOv8 Live Object Detector is Active. Press 'q' to quit.")

    while True:
        ret, frame = cap.read()
        if not ret:
            print("Failed to capture image frame from webcam. Exiting...")
            break

        # Run inference using local YOLO model
        # verbose=False reduces terminal noise
        results = model(frame, verbose=False)
        
        detected_high_conf = False
        highest_conf_class = "unknown"
        highest_confidence = 0.0
        annotated_frame = frame.copy()

        # Iterate over detected bounding boxes
        for result in results:
            boxes = result.boxes
            for box in boxes:
                confidence = float(box.conf[0])
                if confidence > CONFIDENCE_THRESHOLD:
                    detected_high_conf = True
                    
                    # Get box coordinates (x1, y1, x2, y2)
                    x1, y1, x2, y2 = map(int, box.xyxy[0])
                    class_id = int(box.cls[0])
                    class_name = model.names[class_id]

                    if confidence > highest_confidence:
                        highest_confidence = confidence
                        highest_conf_class = class_name

                    # Draw red bounding box (thickness = 2)
                    cv2.rectangle(annotated_frame, (x1, y1), (x2, y2), (0, 0, 255), 2)
                    
                    # Add label name and confidence text
                    label_text = f"{class_name} ({confidence:.2f})"
                    cv2.putText(
                        annotated_frame, 
                        label_text, 
                        (x1, max(y1 - 10, 15)), 
                        cv2.FONT_HERSHEY_SIMPLEX, 
                        0.5, 
                        (0, 0, 255), 
                        2
                    )

        # Trigger snapshot logging & API ingestion with cooldown check
        current_time = time.time()
        if detected_high_conf and (current_time - last_snapshot_time >= COOLDOWN_SECONDS):
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"snapshot_{timestamp}.jpg"
            filepath = os.path.join(output_dir, filename)
            
            # Save frame to disk
            cv2.imwrite(filepath, annotated_frame)
            print(f"[Snap] High confidence detection saved locally: {filepath}")

            # Encode image to Base64 Data URI for the API
            _, buffer = cv2.imencode('.jpg', annotated_frame)
            img_base64 = base64.b64encode(buffer).decode('utf-8')
            photo_data_uri = f"data:image/jpeg;base64,{img_base64}"

            # Prepare report details
            category = map_class_to_category(highest_conf_class)
            title = f"AI Ingestion: {highest_conf_class.capitalize()} Detected"
            description = (
                f"Automated detection of {highest_conf_class} with "
                f"{highest_confidence * 100:.1f}% confidence via live monitoring feed."
            )
            
            # Bengaluru Center default with slight random offsets for visualization
            lat = 12.9716 + random.uniform(-0.015, 0.015)
            lng = 77.5946 + random.uniform(-0.015, 0.015)

            # Ingest to Next.js API
            payload = {
                "title": title,
                "description": description,
                "category": category,
                "latitude": lat,
                "longitude": lng,
                "photo": photo_data_uri,
                "applicant_name": "YOLO Ingestion System",
                "applicant_phone": "080-1234567"
            }

            try:
                print(f"[API] Uploading detection as a new civic report ({highest_conf_class})...")
                res = requests.post(API_URL, json=payload, timeout=5)
                if res.status_code == 201:
                    print(f"[API] Success! Civic report filed with ID: {res.json().get('id')}")
                else:
                    print(f"[API] Error: Server returned status {res.status_code} - {res.text}")
            except Exception as e:
                print(f"[API] Connection error: Could not POST to {API_URL}. Is Next.js server running? ({e})")

            last_snapshot_time = current_time

        # Render processed frame output screen
        cv2.imshow("FixMyWard - Ingestion Layer (YOLOv8 Detection)", annotated_frame)

        # Stop monitoring if user presses 'q' key
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    # Clean up connections
    cap.release()
    cv2.destroyAllWindows()
    print("Video capture feeds closed successfully.")

if __name__ == "__main__":
    main()
