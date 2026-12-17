import tensorflow as tf
import numpy as np
import cv2
import json
import sys
import os

print(">>> TFLite Model Hard Test Initializing...")

DATA_DIR = r"d:\Real World Dataset"

# ===== LOAD CLASS NAMES =====
with open(os.path.join(DATA_DIR, "class_indices.json"), "r") as f:
    class_indices = json.load(f)
classes = list(class_indices.keys())
print("Classes:", classes)

# ===== LOAD TFLITE MODEL =====
interpreter = tf.lite.Interpreter(model_path=os.path.join(DATA_DIR, "cardamom_model.tflite"))
interpreter.allocate_tensors()
input_details = interpreter.get_input_details()
output_details = interpreter.get_output_details()

test_images = ["hal.jpeg", "bol.jpeg", "pol.jpeg", "lol.jpg"]

for img_name in test_images:
    full_path = os.path.join(DATA_DIR, img_name)
    if not os.path.exists(full_path):
        print(f"Skipping {img_name}: Not found.")
        continue

    # ===== PREPROCESS EXACTLY AS GROUND TRUTH =====
    img = cv2.imread(full_path)
    img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    img = cv2.resize(img, (224,224))
    
    img = img.astype(np.float32)
    img = img / 127.5 - 1.0     # preprocess_input [-1.0, 1.0]

    img = np.expand_dims(img, axis=0)

    # ===== RUN INFERENCE =====
    interpreter.set_tensor(input_details[0]['index'], img)
    interpreter.invoke()

    output = interpreter.get_tensor(output_details[0]['index'])[0]
    
    exps = np.exp(output - np.max(output))
    softmax_out = exps / np.sum(exps)

    pred_index = np.argmax(softmax_out)
    confidence = float(np.max(softmax_out))

    print(f"\nImage: {img_name}")
    print(f"  -> Prediction: {classes[pred_index]}")
    print(f"  -> Confidence: {confidence*100:.2f}%")
    print(f"  -> Raw Array: {output}")
