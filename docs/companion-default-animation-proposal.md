# Companion default animation proposal

**Status** — Research and creative direction for review. Implementation is deferred until approval.

Start with two moments that belong to the characters and their rooms. Akira notices the passing train, follows it briefly, and returns his attention to the river. María notices the courtyard cloth catch a gust, follows it with a quick glance, and settles with a small smile. If the learner starts typing or speaking during either moment, the companion attends to them immediately while the body finishes settling.

Review these two performances on the actual VRMs, in the normal desktop and phone framing, and under interruption. The existing [companion animation roadmap](companion-animation-roadmap.md) covers conversation cues and teaching gestures.

## What the current models support

Both assets are VRM 0.x with 54 mapped humanoid bones and zero embedded animation clips. Both have articulated fingers, shoulders, upper chest, feet, toes, bone-driven eyes, separate blinks, five vowel shapes, and a small expression set including joy, sorrow, and surprise. Neither file exposes a dedicated brow-raise or jaw control. Akira has spring bones for his hair, hood, and hood strings. María has them for her hair, coat, and skirt. [Akira VRM](../Client/Characters/Akira.vrm) · [María VRM](../Client/Characters/Maria.vrm)

The current renderer already handles breathing, blinking, finger curls, torso movement, procedural gestures, gaze, and lip sync. Its idle scheduler chooses among four actions per companion, avoids the immediately previous action, and waits roughly 5–12 seconds between actions after the first. Conversational engagement currently lasts about 45 seconds after activity settles. The companion and environment already run on the same scene clock. [Idle scheduler](../Client/src/lib/avatarBehavior.ts) · [Avatar renderer](../Client/src/lib/avatarScene.ts) · [Conversation state](../Client/src/components/CompanionRoom.tsx)

## Character direction and proposed repertoire

**Akira is observant and deliberate.** His eyes lead, his shoulders follow only when something holds his attention, and he returns with a small nod and an unhurried release of the hands.

**María is warm and quick to notice things.** Her attention shows sooner in her expression and shoulders. She opens her hands a little more, and her return to the learner reads as an invitation.

| Moment | Akira | María | What it takes |
| --- | --- | --- | --- |
| Quiet presence | Low-amplitude breathing, quiet blinks, a thumb uncurling, and a small shoulder adjustment. | Soft exhale, brief finger fan, and relaxed shoulder release. | Existing rig and procedural motion. |
| Something moves nearby | Find the train through the bridge opening, follow it, then hold a short beat after it exits. On quieter passes, glance at the river or bookmark. | Look toward the cloth just after the branch stirs. Let a small chin turn and delayed smile follow, with the hair and coat settling last on stronger gusts. | Existing rig, shared scene cues, and spring-bone tuning. |
| Familiar habit | Smooth a cuff or straighten a hood string, then release the wrist. | Settle a jacket sleeve or brush back a strand of hair, leading the release with the elbow. | Original upper-body clips. Visible contact needs rig-specific cleanup and possibly arm IK. |
| Longer pause | Take a compact shoulder stretch or rest the forearms near the waist. | Roll a shoulder, lengthen through the spine, or settle into a more open stance. | A planted stretch can use the current rig. A larger weight transfer needs hips, knees, and foot contacts. |
| Learner returns | Meet the learner’s gaze and give a small nod if the moment allows. | Return the eyes first, then add a brief smile or a small hand lift. | Existing gaze and expressions, triggered by actual activity. |
| Later prop interaction | Touch the bookmark or lift the paperback. | Straighten the cloth or touch the bench edge. | Authored staging, reachable prop placement, and hand targets. The shot may need wider framing. |

Reserve full yawning, folded arms, and hair tucking for a later acting review. Yawning requires more facial articulation than a speech vowel. Folded arms and hair tucking are particularly sensitive to sleeve and hair intersections.

## Game and research references

- **BGMI and Free Fire.** Their player emotes and social lobby material illustrate readable silhouettes and deliberate openings and endings. Apply that clarity to occasional signature gestures while keeping ambient movement quiet. [BGMI emote guide](https://bgmi.helpshift.com/hc/en/6-bgmi/faq/614-how-do-i-use-emotes/?p=all) · [Free Fire 3D Party Lobby](https://ff.garena.com/en/article/1683/)
- **Genshin Impact.** Character showcases use posture, props, and timing to communicate identity. Layla is a reference for restrained acting. These public materials inform creative direction, with no basis here for claims about the internal idle scheduler. [Layla showcase](https://genshin.hoyoverse.com/en/news/detail/25608) · [HoYoverse on Xiao](https://genshin.hoyoverse.com/m/en/news/detail/103849)
- **Uncharted and Unreal Engine.** Naughty Dog presents breathing as a layer. Epic demonstrates upper-body animation layered over an underlying pose. A sleeve adjustment can temporarily own one arm while the stance, breathing, and gaze continue. [Naughty Dog’s animation layers](https://media.gdcvault.com/gdc08/slides/S6169i1.pdf#page=34) · [Epic’s animation slots and per-bone blending](https://dev.epicgames.com/documentation/unreal-engine/animation-slots-in-unreal-engine?lang=en-US)
- **Ghost of Tsushima.** Shared wind gives different materials related motion. María’s cloth, hair, and glance can share a cause with different delays and amplitudes. [Sucker Punch’s wind demonstration](https://www.gdcvault.com/play/1027350/Blowing-from-the-West-Simulating)
- **Conversational gaze.** Coordinated gaze and gesture can help signal turn-taking. Give the learner a visible return of attention before the next conversational gesture. [Microsoft’s turn-taking demo](https://www.microsoft.com/en-us/research/video/facilitating-multiparty-dialog-gaze-gesture-speech-sample1-segment-scene/) · [Pejsa’s gaze animation research](https://graphics.cs.wisc.edu/Papers/2016/Pej16/)

## Recommended architecture

Keep Three.js and `@pixiv/three-vrm` as the runtime. Use a small state machine for conversational priority, a weighted selector for eligible idle actions, and a single pose pipeline. Keep the procedural motion for gaze, blinking, breathing, fingers, and environmental reactions. Use authored clips for actions with precise anticipation, body mechanics, or contact. [Three.js animation actions](https://threejs.org/docs/pages/AnimationAction.html) · [Additive animation utilities](https://threejs.org/docs/pages/AnimationUtils.html)

1. **Conversation takes priority.** Typing, dictation, listening, thinking, reply playback, and active room controls suppress new idle gestures. End an active gesture from its displayed pose. The eyes can return promptly while the arm settles over an initial 250–450 ms tuning window. Release hand contact before blending away. Speech owns the mouth throughout.
2. **Select among actions that fit the moment.** Filter by companion, room event, crop, calm time, and cooldown. Weight the actions that remain, including the option to stay still. Track recently used action families so sleeve and hair adjustments cannot recur back to back. Consider a behavior tree if prop sequences or navigation need more complex decisions. Motion matching is a useful reference for locomotion across a large pose database. [Naughty Dog’s motion-matching research](https://www.naughtydog.com/blog/naughty_dog_at_gdc_2021)
3. **Assign control of the rig.** Evaluate the planted stance, then an authored action on selected bones, then bounded procedural offsets on compatible joints. Resolve gaze and expressions before VRM applies the pose and secondary motion. Use a constrained two-bone solve when a hand or foot needs to reach a target. For weight shifts, preserve heel and toe contacts, limit pelvis movement, and let the knees compensate before allowing a larger move. [Epic’s Two Bone IK demonstration](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-blueprint-two-bone-ik-in-unreal-engine) · [Three.js CCD IK solver](https://threejs.org/docs/pages/CCDIKSolver.html)
4. **Read room events from the scene clock.** Expose the train’s visible position and courtyard gust phase as signals. Vary Akira’s reaction timing, including skipped passes. María can glance just after the branch moves or simply show secondary motion. Suppress reactions during conversation and skip expired events when a hidden tab returns. Detect learner return through actual input or room focus. [Riverside timing](../Client/src/lib/akiraRiverside.ts) · [Courtyard timing](../Client/src/lib/mariaCourtyard.ts)

Start with a calm entry. Make small glances and posture changes eligible after about 5–15 seconds of visibly unoccupied time. Make larger gestures eligible after roughly 45–90 seconds, then lower their frequency after several minutes. These are review values. Conversational availability is independent of how long the room has been open.

## Assets, performance, and limits

- **Original clips and retargeting.** Author signature gestures in Blender. Hand-keyed quaternion tracks are sufficient for simpler app-specific motions. If a portable pipeline is needed, try `.vrma` with Pixiv’s companion package at the installed version. It handles VRM 0.x orientation and scales hip translation, and the result still needs checking on both models. Omit clip gaze and expression tracks where SWARA owns them. [Blender IK authoring](https://docs.blender.org/manual/en/4.5/animation/constraints/tracking/ik_solver.html) · [VRM Animation format](https://vrm.dev/en/vrma/) · [Pixiv’s VRM 0.x conversion](https://raw.githubusercontent.com/pixiv/three-vrm/v3.4.2/packages/three-vrm-animation/src/createVRMAnimationClip.ts)
- **Mocap for reference and blocking.** Pixiv demonstrates Mixamo-to-VRM playback. Try neutral stretches there and study weight transfer in CMU’s capture library. For assets considered for release, verify delivery rights and clean up rest-pose differences, root translation, foot plants, fingers, and costume intersections. [Pixiv examples](https://pixiv.github.io/three-vrm/packages/three-vrm/examples/) · [Adobe Mixamo FAQ](https://helpx.adobe.com/in/creative-cloud/faq/mixamo-faq.html) · [CMU capture library](https://mocap.cs.cmu.edu/info.php)
- **Profile both rooms.** Previous desktop Chromium checks measured about 30 FPS and 16–17 total draw calls. Target the same cadence, zero additional draw calls for pose-only work, and roughly 1 ms of additional CPU time per animated frame as a starting budget. Load only the selected companion’s clips and run contact IK only when needed. Check frame-time spikes, spring stability on tab resume, and mobile thermal behavior. Reduced motion should suppress autonomous gestures and environmental reactions while preserving conversational cues.

## Phases after approval

| Phase | Deliverable | Review gate |
| --- | --- | --- |
| **1. Prove the two performances** | Build Akira’s train glance and María’s courtyard reaction with the current rig and procedural tools. Give each a distinct resting pose and tune the return to attention. | Review both VRMs on desktop and portrait. Interrupt early, at the peak, and during recovery with typing, dictation, and reply playback. Check gaze return and speech clarity. |
| **2. Build the standing repertoire** | Add layered selection and two or three habits per companion, including one original authored gesture each. Tune ambient, longer-idle, and reduced-motion behavior. | Watch five minutes per room for repetition, joint or fabric clipping, and stance stability. Compare muted clips with face and costume cues hidden to test whether movement alone identifies the companion. |
| **3. Add reliable contact** | Prototype a cuff or sleeve adjustment, then evaluate book or cloth interaction. Add a true weight transfer if it reads in the normal camera crop. | Review planted feet and contact frame by frame, including interruption. Profile on the integrated GPU and a physical midrange phone. |

Approve Phase 1 as a pair and compare both performances with the current idle behavior. Look for believable attention to the room, recognizably different companions, and immediate attention when the learner returns. Retargeted clips, physical-phone performance, and the proposed timing values remain unverified.
