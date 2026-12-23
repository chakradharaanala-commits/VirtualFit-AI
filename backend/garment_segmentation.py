import cv2
import torch
import torch.jit
import numpy as np

from pathlib import Path
from sam2.build_sam import build_sam2
from sam2.sam2_image_predictor import SAM2ImagePredictor

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_CONFIG = "configs/sam2.1/sam2.1_hiera_t.yaml"
MODEL_CHECKPOINT = BASE_DIR / "models/sam2/sam2.1_hiera_tiny.pt"

OUTPUT_DIR = BASE_DIR / "uploads"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

if not hasattr(torch.jit, "script"):
    torch.jit.script = torch.jit._script.script

if torch.backends.mps.is_available():
    DEVICE = "mps"
elif torch.cuda.is_available():
    DEVICE = "cuda"
else:
    DEVICE = "cpu"

print("Loading SAM 2.1 Tiny...")

sam_model = build_sam2(
    MODEL_CONFIG,
    str(MODEL_CHECKPOINT),
    device=DEVICE
)

predictor = SAM2ImagePredictor(sam_model)
print(f"SAM 2 loaded on {DEVICE}")


def clean_mask(mask):
    mask = (mask > 0).astype(np.uint8) * 255

    # Close small gaps in the garment
    kernel = np.ones((7, 7), np.uint8)
    mask = cv2.morphologyEx(
        mask, cv2.MORPH_CLOSE, kernel
    )

    # Keep the largest connected region
    count, labels, stats, _ = cv2.connectedComponentsWithStats(
        mask, connectivity=8
    )

    if count > 1:
        largest = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
        mask = np.where(labels == largest, 255, 0).astype(np.uint8)

    # Fill enclosed holes
    flood = mask.copy()
    h, w = mask.shape
    flood_mask = np.zeros((h + 2, w + 2), np.uint8)

    cv2.floodFill(flood, flood_mask, (0, 0), 255)
    holes = cv2.bitwise_not(flood)
    mask = cv2.bitwise_or(mask, holes)

    # Smooth small boundary irregularities
    mask = cv2.GaussianBlur(mask, (5, 5), 0)

    return mask


def extract_garment(
    image_path,
    box,
    output_name="extracted_garment.png",
    positive_points=None,
    negative_points=None
):
    image_path = Path(image_path)

    if not image_path.is_file():
        raise FileNotFoundError(f"Image not found: {image_path}")

    image = cv2.imread(str(image_path))

    if image is None:
        raise ValueError("Unable to read image.")

    height, width = image.shape[:2]

    x1, y1, x2, y2 = map(float, box)

    if not (0 <= x1 < x2 <= width and 0 <= y1 < y2 <= height):
        raise ValueError("Invalid bounding box.")

    image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
    predictor.set_image(image_rgb)

    point_coords = []
    point_labels = []

    for point in positive_points or []:
        point_coords.append(point)
        point_labels.append(1)

    for point in negative_points or []:
        point_coords.append(point)
        point_labels.append(0)

    coords = np.array(point_coords, dtype=np.float32) if point_coords else None
    labels = np.array(point_labels, dtype=np.int32) if point_labels else None

    print("Running garment segmentation...")

    with torch.inference_mode():
        masks, scores, _ = predictor.predict(
            point_coords=coords,
            point_labels=labels,
            box=np.array([x1, y1, x2, y2], dtype=np.float32),
            multimask_output=True
        )

    mask = masks[int(np.argmax(scores))]
    mask = clean_mask(mask)

    image_rgba = cv2.cvtColor(image, cv2.COLOR_BGR2BGRA)
    image_rgba[:, :, 3] = mask

    output_path = OUTPUT_DIR / output_name

    if not cv2.imwrite(str(output_path), image_rgba):
        raise RuntimeError("Could not save garment.")

    print("Garment extraction successful!")
    print(f"Saved: {output_path}")

    return str(output_path)


if __name__ == "__main__":
    print(f"Device: {DEVICE}")
    print("Garment segmentation ready!")
