import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image
import io
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List

# ---------------------------------------------------------
# 1. Configuration & Global State
# ---------------------------------------------------------
class_names = ['engaged', 'not_engaged']
num_classes = len(class_names)
if torch.backends.mps.is_available():
    device = torch.device("mps")
elif torch.cuda.is_available():
    device = torch.device("cuda")
else:
    device = torch.device("cpu")

print(f"Using device: {device}")
model = None

# Inference transforms
inference_transforms = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])

# ---------------------------------------------------------
# 2. Model Loading Logic
# ---------------------------------------------------------
def load_model():
    """Loads the EfficientNet B0 model with custom weights."""
    global model
    print("Loading model...")
    # Re-create the architecture
    # weights=None as per user request to load custom weights
    model_instance = models.efficientnet_b0(weights=None) 
    in_features = model_instance.classifier[1].in_features
    model_instance.classifier[1] = nn.Linear(in_features, num_classes)

    weight_path = "best_efficientnet_b0.pth"
    
    if not os.path.exists(weight_path):
         raise FileNotFoundError(f"Weights file '{weight_path}' not found.")

    # Load weights
    model_instance.load_state_dict(torch.load(weight_path, map_location=device))
    model_instance.to(device)
    model_instance.eval()
    print("Model loaded successfully.")
    return model_instance

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    global model
    try:
        model = load_model()
    except Exception as e:
        print(f"Failed to load model: {e}")
        # We might want to re-raise if strictly required, but logging is good for now
    yield
    # Shutdown
    model = None

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "EfficientNet B0 API is ready"}

@app.post("/predict")
async def predict_image(file: UploadFile = File(...)):
    if model is None:
        raise HTTPException(status_code=500, detail="Model not loaded")

    # Validate file type if needed, but per snippet we just try to open
    try:
        contents = await file.read()
        img = Image.open(io.BytesIO(contents)).convert("RGB")
        
        # Transform
        img_tensor = inference_transforms(img).unsqueeze(0) # Add batch dimension
        img_tensor = img_tensor.to(device)

        # Predict
        with torch.no_grad():
            outputs = model(img_tensor)
            probabilities = torch.nn.functional.softmax(outputs[0], dim=0)
            confidence, predicted_idx = torch.max(probabilities, 0)
        
        predicted_class = class_names[predicted_idx.item()]
        conf_score = confidence.item() * 100

        return {
            "filename": file.filename,
            "predicted_class": predicted_class,
            "confidence_score": conf_score,
            "probabilities": {
                name: prob.item() for name, prob in zip(class_names, probabilities)
            }
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
