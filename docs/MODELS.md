# 模型管理

工单02基线 v0.2.0 的训练参数和下载来源见 README02.md、src/assets.py、configs/models.json。权重校验值与划分摘要见 experiments/WO03.json。所有权重在 Git 外管理。

| 任务 | 版本与本机位置 | 重建 |
|---|---|---|
| D01 YOLO11n | 03.1.0 · models/pcb.pt | 预训练 yolo11n.pt 加 src/pcb.py，18 轮，AdamW |
| D02 PatchCore Lite | 03.1.0 · models/resnet18.pth 与 D02.npz | src/vision.py，正常库 10000 patch |
| D03 ResNet18 | 03.1.0 · models/resnet18.pth 与 D03.npz | src/vision.py，冻结特征与逻辑回归 |
| D04/D05 CNN-AE | v0.2.0 · models/sound.pt | src/sound.py，8 轮 |
| D04/D05 KNN | 03.2.0 · outputs/audio03.npz | python -m algorithms.audio.evaluate |
| 融合和知识检索 | 03.3.0、03.4.0 · configs | 规则与 TF-IDF 索引，无外部权重 |
| Moondream | 本地 Ollama 模型 ID 55fc3abd3867 | ollama pull moondream 后用 ollama list 核对，实际文件由 Ollama 管理 |

对新权重另建目录、记录版本与摘要，重启服务清空模型缓存。未核实版本不覆盖本次实验。
