# 贴图与体感踩格 Implementation Plan

**Goal:** 所有设备使用独立背景和角色动画，新增本地摄像头四格踩踏合作模式。
**Architecture:** 保留原谱和本地音频，移除实际游戏的 sourcePlayback 路由。独立 dance-floor 模块承担摄像头选择、本地 PoseLandmarker、四角投影校准、脚步进入/离开判定和透视落箭头；复用现有 hit/release 判分。
**Tech Stack:** 原生 JS、Canvas、MediaPipe 本地 WASM 与 lite 模型。
**Spec:** 用户本轮明确要求不用游戏视频，选择摄像头踩四格、左右角色合作；手机默认隐藏配置，放平才提供入口。

## Decisions
- 使用脚踝、脚跟、脚尖置信度过滤，连续两帧入格后按下，离格或丢失后释放。不把站立重复算作踩踏。
- 地面校准顺序左上、右上、右下、左下；拒绝退化/自交四边形。
- 四格沿用手机版从左到右←↓↑→，像跳舞毯平铺地面（用户补充已确认），双角色共享得分和生命。
- 摄像头和识别只在用户点击启用后开始，退出/切设备/页面隐藏释放，关闭摄像头即停流。
- 手机必须获得真实平放姿态，未支持姿态或未授权时保持隐藏；桌面入口始终可用。

## Tasks
- [x] 写坐标变换、脚步边沿、低置信度、重叠双脚和设备门控测试并确认失败。
- [x] 实现本地视觉模型、校准与踩格 Canvas 界面，接入合作判分和歌曲时间。
- [x] 所有游戏路由剥离 sourcePlayback；验证原有角色/背景/音频路径。
- [ ] 更新入口和离线清单，运行回归、构建与浏览器流程；按已有授权发布。

## Review focus
- 拒绝相机权限、无摄像头、切换设备时过期流应关闭。
- 追踪丢失和双脚同格不应导致重复得分或长音卡住。
- 暂停/选歌时不应因脚在格内消耗下一局音符。
- 手机姿态抖动应延迟显示，转竖时关闭体感。
- 真实地面踩踏精度须标明需要摄像头实机验证。

## User additions
- Keep original scene left/right and add an always-accessible fullscreen button.
- Restore original health icon strips and original song titles, without phase labels.
- Preview every track cast member with native idle clips, retaining the full decoded cast while picker is open.
- User explicitly approved the original gray holding icon out/in cells ONLY at character changes.
- Local semantic segmentation must confirm ground inside calibration region; no ground blocks enabling and pauses an active round.
- Preserve unchanged-side poses when the opposite actor changes.

## Current source verification
- Source poster standing positions replace the rejected two-row lineup. Actual standard/BF/Erect covers each have independent measured layouts.
- Original stage Lua supplied BF Girlfriend plus speaker (22frames,24.4fps), BF sunset and Erect night backgrounds.
- Original logo returned to measured standard-cover bounds [226,181,128,123]; native source grass/sky extends to fill preview borders.
- ExactwendaEVIL source recovered for CanCan; originalhealthiconstrips restored.
- 185 local tests passed before final source extraction review. Local browsers executed both pose and ground models successfully; physical stepping needs realcamera validation.
- SourceTVpixel recovery is still under quality review; do not call broken alpha cutouts original atlases or ship rejected experiments.

## Final local status
- Physical-control logic now calibrates standing foot height, uses optional worldleg vectors to distinguish forward movement, supports lift/land repeat on one tile, and suppresses false presses aftertrackingloss.
- Source cover props were restored with literal sourceRGB and binaryalpha: stand/computer, clippedcameo, monitor andpinkfragment; nofullunknownactorwasinvented.
- ExactremainingTVcostumes are notinthecreditedFNFpacks; matchednon-FNFmicrowavefamily linksleadtoa404Cocreaproject. Userwasaskedforanexactsourcepacklink.
- Raddy source reconstruction improvedROI/HUDmaskbugsbutthefullfiveposeproofstillhasocclusionandwasnotmappedtoruntime.
