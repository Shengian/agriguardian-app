"""Verify public/model/ metadata, TFLite tensor contract, and sample predictions."""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_DIR = os.path.join(ROOT, "public", "model")


def load_json(name):
    path = os.path.join(MODEL_DIR, name)
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def main():
    class_indices = load_json("class_indices.json")
    solutions = load_json("solution.json")
    config = load_json("model_config.json")

    print("Config:", config)
    print("Classes:", class_indices)

    for key in class_indices:
        assert key in solutions, f"Missing '{key}' in solution.json"
        for field in ("disease_name", "description", "solution", "prevention"):
            assert field in solutions[key], f"Missing '{field}' for '{key}' in solution.json"

    try:
        from ai_edge_litert.interpreter import Interpreter
    except ImportError:
        try:
            import tensorflow as tf
            Interpreter = tf.lite.Interpreter
        except ImportError:
            print("JSON validation passed. Install ai-edge-litert or tensorflow to run inference checks.")
            return 0

    import numpy as np
    from PIL import Image

    model_rel = config["modelFile"].lstrip("/").replace("/", os.sep)
    model_path = os.path.join(ROOT, "public", model_rel)
    interp = Interpreter(model_path=model_path)
    interp.allocate_tensors()

    in_det = interp.get_input_details()[0]
    out_det = interp.get_output_details()[0]
    print("Input tensor:", in_det["shape"].tolist(), in_det["dtype"])
    print("Output tensor:", out_det["shape"].tolist(), out_det["dtype"])

    assert int(out_det["shape"][-1]) == len(class_indices), (
        f"Output classes ({out_det['shape'][-1]}) != class_indices count ({len(class_indices)})"
    )

    idx_to_class = {v: k for k, v in class_indices.items()}
    size = int(in_det["shape"][1])
    mode = config.get("preprocessing", "raw_0_255")

    samples_dir = os.path.join(ROOT, "samples")
    if os.path.isdir(samples_dir):
        for fname in sorted(os.listdir(samples_dir)):
            if not fname.lower().endswith((".jpg", ".jpeg", ".png")):
                continue
            im = Image.open(os.path.join(samples_dir, fname)).convert("RGB").resize((size, size), Image.BILINEAR)
            arr = np.array(im, dtype=np.float32)
            if config.get("colorOrder", "RGB").upper() == "BGR":
                arr = arr[:, :, ::-1]
            if mode == "neg1_to_1":
                arr = (arr - 127.5) / 127.5
            elif mode == "zero_to_1":
                arr = arr / 255.0
            interp.set_tensor(in_det["index"], np.expand_dims(arr, 0))
            interp.invoke()
            out = interp.get_tensor(out_det["index"])[0]
            pred_idx = int(np.argmax(out))
            print(f"  {fname:15s} -> {idx_to_class[pred_idx]:22s} ({out[pred_idx]*100:.1f}%)")

    return 0


if __name__ == "__main__":
    sys.exit(main())
