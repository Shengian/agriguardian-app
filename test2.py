import sys
import os

sys.path.append(r"d:\Real World Dataset")

import tensorflow as tf
import numpy as np

interpreter = tf.lite.Interpreter(model_path=r"d:\Real World Dataset\cardamom_model.tflite")
interpreter.allocate_tensors()
input_details = interpreter.get_input_details()
output_details = interpreter.get_output_details()

print("\n--- TEST PURE ZERO TENSOR (Empty Canvas) ---")
z = np.zeros((1, 224, 224, 3), dtype=np.float32)

interpreter.set_tensor(input_details[0]['index'], z)
interpreter.invoke()
print("OUTPUT (RAW 0):", interpreter.get_tensor(output_details[0]['index'])[0])
