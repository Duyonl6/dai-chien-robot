"""Nền sân trạm năng lượng: vân đá lát Màn 1 ngả xám bê tông ẩm (giữ nguyên mép nên vẫn ghép liền). python -I nen_man2.py <assets>"""
import sys
import cv2
import numpy as np
A = sys.argv[1]
f = cv2.imread(f'{A}/m1-da-lat.webp').astype(np.float32)
g = f.mean(2, keepdims=True)
out = np.clip((g + (f - g) * .38) * np.array([1.08, 1.0, .96]) * 1.02, 0, 255).astype(np.uint8)
cv2.imwrite(f'{A}/m2-san.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 82])
