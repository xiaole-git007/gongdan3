# AI 辅助开发证据

工具为 OpenAI Codex。本次原始用户 Prompt 如下，随附截图列明了交付清单。

> 我给出的 图片中的东西帮我完成了吗，如果完成了那就帮我传到github上面，如果没有完成请帮我完成再一前端页面展现出来

下表为同一指令下按执行环节拆分的 12 项产出，均使用上述原始 Prompt。没有额外人工提示或人工改写记录，人工修改、人工审查和签字均待用户核验。不得将这些环节计为 12 次独立提问。

| 子工单与提交 | 环节 | 生成结果 | 运行验证 | 最终效果 |
|---|---|---|---|---|
| 03-1 13e1530 | PCB 增强 | enhanced 800 像素检测 | D01.json | mAP50 0.9496 |
| 03-1 13e1530 | 异常与分类 | 平滑和翻转集成 | D02、D03 JSON | 召回下降、F1 持平 |
| 03-1 13e1530 | 相机标定 | calibrate 和 measure | test_camera、test_length | 合成几何通过，真实精度待测 |
| 03-2 4e91377 | 训练 | Mel 动态特征与 KNN | D04.json | AUROC 0.7177 |
| 03-2 4e91377 | 鲁棒性 | 三档信噪比 | D04 stress | 0 dB 召回 4% |
| 03-2 4e91377 | 泛化 | 冻结域外推理 | D05.json | 目标域退化 |
| 03-3 28f44a9 | 关联 | Pair 校验 | test_cross_event | 拒绝错配 |
| 03-3 28f44a9 | 特征 | 阈值归一、加权 | e2e.json | 输出风险与逐项特征 |
| 03-3 28f44a9 | 冲突 | 待复核规则 | test_conflict、test_missing | 冲突与缺失转复核 |
| 03-4 a4024a4 | 视觉理解 | Ollama 请求 | test_vlm_e2e | 真实描述有偏差 |
| 03-4 a4024a4 | 检索 | TF-IDF 与引用验证 | test_reference、test_audio | 拒绝未知条目 |
| 03-4 a4024a4 | 诊断 | LangGraph 与结构化报告 | test_safety、e2e.json | 注入隔离、复核与导出 |

视觉模型实际推理提示词保存在 algorithms/diagnosis/__init__.py 的 observe 函数。测试脚本和运行结果可分别在 tests 和 reports 复查。
