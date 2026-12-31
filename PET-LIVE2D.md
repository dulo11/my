# 小屋动态角色
自动模式按设备和模型清单选择画面。轻量模式停止小屋角色动画，互动模式只用本站分层角色。系统开启减少动态效果时优先静止。模型只加载在自己的小屋，睡眠时使用闭眼分层角色。发色、装扮和路线需要模型本身支持，当前 Live2D 以模型原貌显示。

## 安装已授权的 Cubism 模型
1. 从官方 SDK for Web 取得兼容的 Cubism Core，在部署产物 /live2d/live2dcubismcore.min.js 提供运行库。请按许可分发，无需将专有文件提交到公开仓库。
2. 将有网页发布许可的模型文件夹完整放入 source/live2d/fox/，保留贴图、动作和 moc3 的相对路径。文件会公开提供，请勿包含工程源文件和密钥。
3. 在 source/live2d/models.json 中按实际文件名填入映射，使用英文、数字、下划线、连字符路径。例子如下。
```json
{
 "fox/feminine/4": "/live2d/fox/awake.model3.json",
 "fox/feminine/3": "/live2d/fox/human.model3.json"
}
```
键依次为 cat、dog、rabbit、fox、penguin、dragon 之一，feminine 或 masculine，3 化形或 4 觉醒。只写已安装的项目。空清单保持互动动画，不请求第三方脚本。
4. 部署后刷新小屋并选择 Live2D。成功显示 Live2D，未配置或失败会保留原有形象。此适配器使用 PixiJS 6.5.10 和 pixi-live2d-display 0.4.0 Cubism 4 适配器，按需从 jsDelivr 加载。

## 狐狸独立蒙皮原型
/pets/fox-lab/ 可无需登录预览新狐狸及待机、开心、睡眠、外出、说话动作。觉醒女性狐狸的小屋画面也可选「狐狸精细试验」。默认自动模式和其他角色不变。
- 原创独立主体、单尾透明贴图；WebGL 网格由九条四节弹簧骨链驱动，根部固定、尾尖延迟响应。
- Canvas 组合独立耳朵、外侧发丝、眼睛、嘴部；外出是原地轻微步态起伏，尚未制作独立腿部走路动画。
- 暂停、离屏、页面不可见和减少动态效果时节省资源，加载失败保留原版。
- 此原型为本站自研的 WebGL/Canvas 动画，并非 Cubism 模型。真正 Cubism 需外部编辑器生成授权的 .moc3 及贴图、参数、物理文件。
