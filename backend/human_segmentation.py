import cv2
import mediapipe as mp

# Initialize MediaPipe Selfie Segmentation
mp_selfie_segmentation = mp.solutions.selfie_segmentation

segment = mp_selfie_segmentation.SelfieSegmentation(
    model_selection=1
)

# Open webcam
cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("Error: Cannot access webcam")
    exit()

print("VirtualFit AI - Human Segmentation Started")
print("Press Q to close")

while cap.isOpened():

    success, frame = cap.read()

    if not success:
        print("Unable to read camera frame")
        break

    frame = cv2.flip(frame, 1)

    # Convert frame to RGB
    rgb_frame = cv2.cvtColor(
        frame,
        cv2.COLOR_BGR2RGB
    )

    # Perform human segmentation
    results = segment.process(rgb_frame)

    # Generate segmentation mask
    mask = results.segmentation_mask

    condition = mask > 0.5

    # Create background image
    background = cv2.GaussianBlur(
        frame,
        (55, 55),
        0
    )

    # Separate person from background
    output = frame.copy()

    output[~condition] = background[~condition]

    cv2.imshow(
        "VirtualFit AI - Human Segmentation",
        output
    )

    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

cap.release()
segment.close()
cv2.destroyAllWindows()