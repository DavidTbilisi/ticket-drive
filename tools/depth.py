# Depth maps for the dashcam photos: img/<name> -> img/depth/<name>.png (white = near), read by the dashcam game's shader.
# Model: Depth Anything V2 Small (Apache-2.0), ONNX from huggingface.co/onnx-community/depth-anything-v2-small.
# usage: python depth.py model.onnx list.txt   (list = one image file name per line; needs onnxruntime, numpy, pillow)
import sys, os
import numpy as np, onnxruntime as ort
from PIL import Image, ImageFilter

model, names = sys.argv[1], open(sys.argv[2]).read().split()
session = ort.InferenceSession(model)
os.makedirs('img/depth', exist_ok=True)
MEAN, STD = np.array([0.485, 0.456, 0.406]), np.array([0.229, 0.224, 0.225])

for i, name in enumerate(names):
    img = Image.open('img/' + name).convert('RGB')
    w, h = img.size
    W = 518; H = max(14, round(h * W / w / 14) * 14)  # the model needs sides that are multiples of 14
    x = (np.asarray(img.resize((W, H), Image.BICUBIC), np.float32) / 255 - MEAN) / STD
    d = session.run(None, {'pixel_values': x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0]
    d = (d - d.min()) / (d.max() - d.min() + 1e-6)
    # small and blurred: the shader only needs the broad shape, and soft edges smear less when the camera moves
    out = Image.fromarray((d * 255).astype(np.uint8)).resize((256, round(256 * h / w)), Image.BILINEAR).filter(ImageFilter.GaussianBlur(2))
    out.save(f'img/depth/{name}.png', optimize=True)
    print(f'{i + 1}/{len(names)} {name}', flush=True)
