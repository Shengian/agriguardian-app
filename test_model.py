import json

def read_tflite_model(model_path):
    try:
        import tensorflow as tf
        interpreter = tf.lite.Interpreter(model_path=model_path)
        interpreter.allocate_tensors()
        
        input_details = interpreter.get_input_details()
        output_details = interpreter.get_output_details()
        
        print("INPUT:")
        for i in input_details:
            print(f"Name: {i['name']}, Shape: {i['shape']}, Type: {i['dtype']}")
            
        print("OUTPUT:")
        for o in output_details:
            print(f"Name: {o['name']}, Shape: {o['shape']}, Type: {o['dtype']}")
            
    except Exception as e:
        print(f"Error: {e}")

read_tflite_model("public/model/cardamom_model.tflite")
