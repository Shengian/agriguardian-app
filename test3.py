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

img = cv2.imread(r"d:\Real World Dataset\lol.jpg")
img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
img = cv2.resize(img, (224,224))
img_float = img.astype(np.float32)

print("\n--- TEST Mean Subtraction (sub 127.0) ---")
img_sub = img_float - 127.0
img_t = np.expand_dims(img_sub, axis=0)

interpreter.set_tensor(input_details[0]['index'], img_t)
interpreter.invoke()
print("OUTPUT LOL.JPG (sub 127):", interpreter.get_tensor(output_details[0]['index'])[0])
