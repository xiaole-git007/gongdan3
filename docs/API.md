# API

服务限定本机 8033 端口，JSON 请求。详见 schemas/openapi.json、pair.json 和 report.json。调用示例在 PowerShell 执行。

~~~powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8033/api/run -ContentType application/json -Body '{"vision_index":80,"audio_index":0,"use_vlm":true}'
~~~

| 方法和路径 | 说明 |
|---|---|
| GET /api/dashboard | reports 中的指标与联调样例 |
| GET /api/media/{d}/{index} | 按清单索引读取原始证据，仅本地 |
| GET /api/vision/{d}/{index} | D01 框、D02 热图或 D03 分数 |
| GET /api/audio/{d}/{index} | D04、D05 频谱、距离与阈值 |
| POST /api/calibrate | boards 为同尺寸棋盘图 Base64 数组，square_mm 为实测格长，返回 K、dist、rms_px |
| POST /api/measure | points 包含两组像素坐标，mm_px、target、tolerance 与可选 calibration 共同计算偏差 |
| POST /api/fusion | 输入 Pair，返回归一化特征、逐项判定和冲突 |
| POST /api/diagnose | 输入 Pair，执行无图检索及报告生成 |
| POST /api/run | 联合推理，返回 report、dimension、source_indices、created_at、experiment |
| GET /api/artifact/{kind} | config、tests、experiment、docs |

索引越界返回 404 或请求校验 422。错误配对、重复模态、未知字段返回 422。未提供录音用 null。默认模型由 QC_VLM 指定，未设置时为 moondream。模型不可用时报告保留 unavailable。独立接口不校验使用者身份，禁止向外网暴露。
