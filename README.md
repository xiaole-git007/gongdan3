# 工单 03 · 工业产品多模态质检与诊断

承接工单 02 提交 22a3753。验收首页展示五组真实单模态对照和测试结果。水泵联调采用独立铸件图、模拟标定和独立录音，强制标记 synthetic。禁止作为生产放行依据。

## 启动

已有工单 02 资产和 Python 环境时，在项目根目录执行 python start03.py，浏览器访问 http://127.0.0.1:8033/ 。无需使用旧版 index.html。只在本机启动服务，API 文档位于 /docs。退出服务按 Ctrl+C。

新环境建议 Python 3.9.25 x64。PowerShell 中执行以下命令。

~~~powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
$env:PYTHONPATH="$PWD"
$env:OPENBLAS_NUM_THREADS="1"
$env:OMP_NUM_THREADS="1"
$env:YOLO_OFFLINE="true"
ollama pull moondream
python start03.py
~~~

需安装并运行 Ollama。没有数据的克隆可先查看汇总。执行真实推理前，按 [工单02说明](README02.md) 的重建步骤生成 datasets、golden_test_set 和 models，再执行 python -m algorithms.audio.evaluate 生成 outputs/audio03.npz，重启服务。资产须获得相应使用许可。当前电脑通过目录联接复用工单02三项目录，勿在联接上重建、删除或覆盖资产。外部模型不会上传。

## 验收路线

先看 [实测记录](reports/SUMMARY.md)，在验收页点「详情」查看各指标。点「新建检测」沿用 80 和 0 两个索引，运行联合检测，查看冲突、诊断依据，提交复核，再导出 JSON 或打印。更多说明见 [端到端演示](docs/DEMO.md)。

| 目录 | 用途 |
|---|---|
| algorithms/vision、audio、fusion、diagnosis | 工单03四个算法模块 |
| backend、frontend | FastAPI 与本机工作台 |
| configs、schemas | 版本参数、请求及响应契约 |
| tests/unit、integration、golden、security | 自动验证及安全回归 |
| reports、experiments | 测试、诊断样例及同集实验 |
| src、web | 工单02训练推理及旧工作台 |
| docs | [算法](docs/DESIGN.md) · [接口](docs/API.md) · [模型](docs/MODELS.md) · [AI 记录](docs/AI.md) |

## 复算

以下命令在外部资产完整的本地副本中依次运行。复算会更新本项目报告。请保存原记录，并在独立目录复现。浏览器测试用另一环境安装 Playwright 并使用已安装的 Chrome。

~~~powershell
python -m algorithms.vision.evaluate
python -m algorithms.audio.evaluate
python -m backend.main
python -m tests.run03
python -m experiments.record
python tests/browser03.py
~~~

最后一条需要 8033 服务在线。端到端测试检查 Moondream 实际可用，离线禁用时该项会失败。保留真实失败记录。分支与审查见 [PR 列表](https://github.com/xiaole-git007/gongdan3/pulls?q=is%3Apr)。自动合并未经独立人工评审。

## 合并后的本地筛查

工作台左上角可切换「模型推理」和「本地筛查」。后者支持自有文件上传、两点标定测量、音频波形、浏览器复核、六个模拟样例以及 25 页工单原型。打开 /?mode=local#upload 直接上传，/?mode=local#references 查看原型。双击 frontend/index.html 支持离线使用。本地筛查采用灰度标准差、像素距离和峰均比，不调用训练模型。样本及复核按浏览器来源存储在 IndexedDB 的 IndustrialQC-v1。离线文件、HTTP 本地筛查与模型推理的历史分开保存。老用户请从原路径的兼容入口查看旧记录。
浏览器验收脚本为 tests/browser_local.py 和 tests/browser03.py。需要本机 8033 端口服务运行。
