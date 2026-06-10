# Interpretree 口译成长树

一个面向口译课程训练的微型网页智能体 demo，围绕源语重述与中英文转换两类核心技能，提供录音、上传材料、AI 对话陪练、逐词反馈、能力画像和成长树激励。

## 在线演示

https://interpretree-stitch-site.vercel.app/

## 主要功能

- 首页成长树与今日训练建议
- 源语重述：中中、中英、英英
- 中英文转换：中译英、英译中
- 录音计时、浏览器录音转写、文本提交
- Minimax AI 对话反馈与训练题生成
- Minimax TTS 朗读反馈
- 上传材料与专项训练路径
- 逐词反馈、能力画像、历史记录、反思报告摘要

## 本地运行

```bash
cd interpretree-stitch-site
python3 -m http.server 5180
```

打开：

```text
http://localhost:5180/
```

## 环境变量

AI 功能依赖 Vercel 服务端环境变量：

```text
MINIMAX_API_KEY
```

不要把 API Key 写进前端文件或提交到 GitHub。

