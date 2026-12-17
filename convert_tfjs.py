import sys
import os
sys.path.append(r"d:\Real World Dataset")
import tensorflowjs as tfjs

tfjs.converters.convert_tf_saved_model(
    r"d:\Real World Dataset\cardamom_savedmodel",
    r"d:\Agriguardian App\public\model\tfjs"
)
print("TFJS CONVERSION DONE!")
