from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from ultralytics import YOLO
import cv2
import numpy as np

app = FastAPI()

# Allow the React app (Vite dev server) to talk to this backend.
# If `npm run dev` shows a different address, add it to this list.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load YOLO (downloads yolov8n.pt the first time)
model = YOLO("yolov8n.pt")


# Home endpoint
@app.get("/")
def home():
    return {"message": "Welcome to FastAPI!"}


# Read uploaded image
def read_image(file: UploadFile):
    contents = file.file.read()
    image_array = np.frombuffer(contents, np.uint8)

    if image_array.size == 0:
        raise HTTPException(status_code=400, detail="Empty image file")

    image = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

    if image is None:
        raise HTTPException(status_code=400, detail="Invalid image file")

    return image


# Image dimensions
@app.post("/upload")
def upload_image(file: UploadFile = File(...)):
    image = read_image(file)
    height, width = image.shape[:2]

    return {
        "filename": file.filename,
        "width": width,
        "height": height,
    }


# YOLO detection with bounding boxes
@app.post("/detect")
def detect_objects(file: UploadFile = File(...)):
    image = read_image(file)
    height, width = image.shape[:2]

    results = model(image)
    objects = []

    for box in results[0].boxes:
        class_id = int(box.cls.item())
        x1, y1, x2, y2 = box.xyxy[0].tolist()

        objects.append({
            "label": model.names[class_id],
            "confidence": round(box.conf.item(), 3),
            "box": [x1, y1, x2, y2],
        })

    return {
        "filename": file.filename,
        "width": width,
        "height": height,
        "objects": objects,
    }