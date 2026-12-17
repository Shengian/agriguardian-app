import sys
import os

sys.path.append(r"d:\Real World Dataset")

import tensorflow as tf
import numpy as np
import cv2

interpreter = tf.lite.Interpreter(model_path=r"d:\Real World Dataset\cardamom_model.tflite")
interpreter.allocate_tensors()
input_details = interpreter.get_input_details()
output_details = interpreter.get_output_details()

print("\n--- TEST EXACT predict.py LOGIC (BGR OpenCV, No manual scale) ---")
img = cv2.imread(r"d:\Real World Dataset\lol.jpg")  # BGR natively in OpenCV!
img = cv2.resize(img, (224, 224))
img = img.astype(np.float32)  # [0, 255] float32

img_t = np.expand_dims(img, axis=0)

interpreter.set_tensor(input_details[0]['index'], img_t)
interpreter.invoke()
out = interpreter.get_tensor(output_details[0]['index'])[0]
print("OUTPUT LOL.JPG (BGR [0-255]):", out)
print("max probability index:", np.argmax(out))

# Also run against a theoretical solid green BGR array
g_bgr = np.zeros((1, 224, 224, 3), dtype=np.float32)
g_bgr[0, :, :, 1] = 255.0  # Green channel is index 1 in BGR and RGB
interpreter.set_tensor(input_details[0]['index'], g_bgr)
interpreter.invoke()
print("OUTPUT GREEN LEAF (BGR [0-255]):", interpreter.get_tensor(output_details[0]['index'])[0])

