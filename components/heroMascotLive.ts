/**
 * The red panda after the entrance ("Mode E", approved 2026-12-07): one canvas, one visible mascot.
 *
 *   phone   full body from stacked-alpha H.264 video (mascot-phone / -reverse / laugh-stacked /
 *           typing-stacked), composited with WebGL (colour + alpha) and drawn into the canvas. He
 *           reads (ping-pong between P50 and P95 across the forward and reversed clips), likes and
 *           laughs, and types and publishes an update (typing, then straight into the laugh: both
 *           clips start on the idle frame that ends the reading pass, so no cut).
 *   head    cursor tracking (mouse only): the real idle body P24..P38 without its head, breathing on a
 *           slow loop, plus head sprites on its neck: centre (front), left or right. Horizontal only.
 *           The cursor changes only where the head looks; torso, paws, phone, bag and feet never move.
 *   The two meet on the real frame P24 (body 0 + head c/0 == video frame P24): no seam. Whole frames
 *   only: no morphs, crossfades, rotations or warps.
 *
 * The HeroMascot controller owns the clock (calls tick from its one animation frame loop), visibility,
 * pausing and the community updates; this module only decides which frame is on screen and reports
 * what he is doing through onEvent. No React, no timers of its own: destroy() releases everything.
 */
import { BODY_FRAMES, bodyRef, HEAD_ARMS, HEAD_PACKS, HEAD_RECT, headRef, PACK_OFFSETS, PHONE_VIDEO, type HeadArmName, type HeadPack } from "./heroMascotHeadData";

export type Zone = "phone" | "left" | "centre" | "right";
export type LiveEvent =
  | "first-frame" // the canvas shows its first picture (swap the visible layer now)
  | "laugh-start"
  | "like" // his finger touches the screen (laugh 1.08 s)
  | "others-like" // laugh 5.6 s
  | "laugh-end"
  | "typing-start" // his thumbs start typing (typing clip 0.5 s)
  | "publish" // his thumbs stop: the update is sent (typing clip 5.25 s)
  | "tracking-ready" // head sprites downloaded: cursor tracking available
  | "error"; // video or WebGL failure: the controller falls back to the poster

export type LiveMascot = {
  tick: (now: number) => void;
  /** pause / resume the videos (off screen, hidden tab) */
  setActive: (on: boolean) => void;
  /** cursor x relative to his head, in his frame widths (negative = left of him) */
  pointer: (nx: number, timeStamp: number) => void;
  pointerLeave: () => void;
  /** he laughs the next time he finishes a reading pass (never interrupts tracking) */
  requestLaugh: () => void;
  /** he types and publishes an update the next time he finishes a reading pass, then laughs (the
   *  laugh clip continues from the typing clip's last frame); never interrupts tracking */
  requestPost: () => void;
  /** reading at the phone (not turning, tracking or laughing): updates may arrive */
  isReading: () => boolean;
  activity: () => string;
  /** a visitor wants him now, mid typing or laugh: fire what is still due and jump to the reading pose (hide the cut with a dissolve) */
  calm: () => void;
  resize: () => void;
  destroy: () => void;
};

const BASE_FPS = 24;
const TRAVEL = 1.5; // speed while turning towards a new target (x the per-frame motion factor)
const BODY_SPEED = 0.5; // the body loop runs at half speed: slow breathing, not bobbing
const ZONE_IN = 0.32;
const ZONE_OUT = 0.22; // hysteresis
const ZONE_DEBOUNCE = 80; // ms a new zone must persist (a cursor merely passing through is ignored)
const STILL_TO_PHONE = 9000; // cursor resting this long WHILE HE FACES IT: back to the phone
const LEAVE_TO_PHONE = 1500; // cursor gone this long: back to the phone
const BLINK_EVERY: readonly [number, number] = [2600, 4800];
const RETURN_RATE = 2.5; // playback rate while backing up from the phone to face a visitor
const CACHE_MAX = 120; // decoded bitmaps kept (LRU)
const LAUGH_LIKE = 26; // laugh frames (1.08 s, finger on the screen)
const LAUGH_OTHERS = 134; // 5.6 s
const FIRST_FRAME_TIMEOUT = 8000; // ms from the first tick (covers both upload paths)

type VideoKey = "Pf" | "Pr" | "X" | "T";
type Clip = HTMLVideoElement & { prepared?: number; ready?: boolean };

/** WebGL plus H.264 (High profile): every current browser, Safari and iOS included. */
export function liveMascotSupported() {
  try {
    const v = document.createElement("video");
    if (!v.canPlayType('video/mp4; codecs="avc1.64001F"')) return false;
    const c = document.createElement("canvas");
    return !!c.getContext("webgl");
  } catch {
    return false;
  }
}

export function createLiveMascot(opts: {
  canvas: HTMLCanvasElement;
  /** fine pointer: download the head sprites and follow the cursor */
  tracking: boolean;
  /** where the hidden video elements live (inside the aria-hidden stage) */
  host: HTMLElement;
  onEvent: (e: LiveEvent, detail?: string) => void;
}): LiveMascot {
  const { canvas, host, onEvent } = opts;
  const ctx = canvas.getContext("2d")!;
  const VM = PHONE_VIDEO;
  const LAST = VM.frames.Pf - 1;
  const READ = VM.readingStart;

  let destroyed = false;
  let failed = false;
  let active = true;
  let firstShown = false;
  let startedAt = 0; // first tick: the watchdog runs only once the controller starts ticking
  const fail = (reason: string) => {
    if (failed || destroyed) return;
    failed = true;
    onEvent("error", reason);
  };

  /* ---- state ---- */
  const S = {
    mode: "full" as "full" | "head",
    arm: "P" as "P" | "X" | "T" | HeadArmName,
    idx: LAST, // full mode: P frame index (0 = P24); head mode: head frame index
    dir: 1,
    acc: 0,
    laughI: -1,
    bk: 0, // body loop frame
    bdir: 1,
    bacc: 0,
    trip: null as null | "out" | "back", // a short excursion to the hold's own blink
    seek: false,
    nextBlink: 0,
    shown: "",
  };
  let zone: Zone = "phone";
  let target: Zone = "phone";
  let pendingZone: Zone | null = null;
  let pendingSince = 0;
  let lastMove = 0;
  let pointerIn = false;
  let leftAt = 0;
  let facingSince = 0; // when he last arrived on the visitor's look (the still timeout counts from here)
  let laughWanted = false;
  let postWanted = false;
  let typingSent = false;
  let publishSent = false;
  let typingCut = false; // a visitor arrived mid-typing: jumped to the mirrored frame once
  let likeSent = false;
  let othersSent = false;
  let lastNow = performance.now();
  let headsReady = false;
  let fullSince = performance.now();

  const armFor = (z: Zone): HeadArmName => (z === "left" ? "V" : z === "right" ? "W" : "C");
  const setTarget = (z: Zone) => {
    zone = z;
    target = z;
    S.trip = null;
    S.seek = false;
  };
  const parkOf = (): readonly [number, number] => (target === "phone" ? [READ, LAST] : HEAD_ARMS[armFor(target)].park);
  const parked = () => {
    if (target === "phone") return S.mode === "full" && S.arm === "P" && S.idx >= parkOf()[0];
    const [p0, p1] = parkOf();
    return S.mode === "head" && S.arm === armFor(target) && S.idx >= p0 && S.idx <= p1;
  };

  /* ---- video: stacked alpha, WebGL ---- */
  const V = {} as Record<VideoKey, Clip>;
  const vFrame: Partial<Record<VideoKey, number>> = {};
  let cur: VideoKey | null = null;
  let pend: { k: VideoKey; f: number } | null = null;
  let vFresh = false;
  let glBroken = "";
  const glc = document.createElement("canvas");
  glc.width = VM.width;
  glc.height = VM.height;
  const gl = glc.getContext("webgl", { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true, antialias: false });
  const onLost = (e: Event) => {
    e.preventDefault();
    fail("webgl-lost");
  };
  glc.addEventListener("webglcontextlost", onLost);
  if (gl) {
    const TH = VM.height * 2 + VM.gap;
    const sh = (t: number, src: string) => {
      const o = gl.createShader(t)!;
      gl.shaderSource(o, src);
      gl.compileShader(o);
      return o;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, "attribute vec2 a; varying vec2 u; void main(){ u = vec2((a.x+1.0)*0.5, (1.0-a.y)*0.5); gl_Position = vec4(a,0.0,1.0); }"));
    // colour is premultiplied in the file; alpha is the lower half
    gl.attachShader(
      p,
      sh(
        gl.FRAGMENT_SHADER,
        `precision mediump float; varying vec2 u; uniform sampler2D t;
        void main(){ vec3 c = texture2D(t, vec2(u.x, u.y * ${(VM.height / TH).toFixed(6)})).rgb;
        float al = texture2D(t, vec2(u.x, ${((VM.height + VM.gap) / TH).toFixed(6)} + u.y * ${(VM.height / TH).toFixed(6)})).r;
        gl_FragColor = vec4(min(c, vec3(al)), al); }`,
      ),
    );
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) glBroken = "webgl-link";
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(p, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.viewport(0, 0, VM.width, VM.height);
    gl.clearColor(0, 0, 0, 0);
  } else glBroken = "no-webgl";

  const listeners: Array<() => void> = [];
  const makeClip = (k: VideoKey, preload: boolean) => {
    const v = document.createElement("video") as Clip;
    v.muted = true;
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.disablePictureInPicture = true;
    v.preload = preload ? "auto" : "none";
    v.setAttribute("aria-hidden", "true");
    v.tabIndex = -1;
    // decoded but never seen: fully transparent, inside the mascot frame box, full height and with
    // the stacked frame's own proportions. Measured in WebKit: a 2 px video plays but hands out no
    // decoded frames, and a box of another shape hands out letterboxed frames (half his width).
    // Engines also stop decoding a detached or display:none video.
    v.style.cssText = `position:absolute;left:0;top:0;height:100%;width:auto;aspect-ratio:${VM.width}/${VM.height * 2 + VM.gap};opacity:0;pointer-events:none`;
    const onSeeked = () => {
      v.ready = true;
    };
    const onError = () => fail(`video-error-${k}-${v.error?.code ?? 0}`);
    v.addEventListener("seeked", onSeeked);
    v.addEventListener("error", onError);
    listeners.push(() => {
      v.removeEventListener("seeked", onSeeked);
      v.removeEventListener("error", onError);
    });
    if (preload) v.src = VM.src[k];
    host.appendChild(v);
    V[k] = v;
    const cb: VideoFrameRequestCallback = (_n, m) => {
      if (destroyed) return;
      vFrame[k] = Math.round(m.mediaTime * VM.fps);
      if (k === cur) vFresh = true;
      v.requestVideoFrameCallback(cb);
    };
    if (typeof v.requestVideoFrameCallback === "function") v.requestVideoFrameCallback(cb);
    else {
      const onTime = () => {
        vFrame[k] = Math.min(VM.frames[k] - 1, Math.floor(v.currentTime * VM.fps));
        if (k === cur) vFresh = true;
      };
      v.addEventListener("timeupdate", onTime);
      listeners.push(() => v.removeEventListener("timeupdate", onTime));
    }
  };
  makeClip("Pf", true);
  makeClip("Pr", true);
  makeClip("X", false);
  makeClip("T", false);
  const load = (k: "X" | "T") => {
    if (!V[k].getAttribute("src")) {
      V[k].preload = "auto";
      V[k].src = VM.src[k];
    }
  };
  const loadLaugh = () => load("X");
  const startLaugh = () => {
    likeSent = false;
    othersSent = false;
    switchTo("X", 0);
    onEvent("laugh-start");
  };

  const prepare = (k: VideoKey, f: number) => {
    const v = V[k];
    if (k === cur || (v.prepared === f && !v.seeking)) return;
    v.pause();
    v.prepared = f;
    v.ready = false;
    v.currentTime = (f + 0.5) / VM.fps;
  };
  const switchTo = (k: VideoKey, f: number) => {
    prepare(k, f);
    pend = { k, f };
  };
  const activate = (k: VideoKey) => {
    if (cur && cur !== k) V[cur].pause();
    cur = k;
    pend = null;
    checkNext = true;
    V[k].prepared = -1;
    vFrame[k] = Math.round(V[k].currentTime * VM.fps - 0.5);
    vFresh = true;
  };
  const play = (v: Clip, rate: number) => {
    if (v.playbackRate !== rate) v.playbackRate = rate;
    if (active && v.paused && !v.ended)
      v.play().catch((e: unknown) => {
        // autoplay refused (iOS low-power mode, data saver): the poster stays
        if (e instanceof DOMException && e.name === "NotAllowedError") fail("autoplay-refused");
      });
  };
  /* The texture comes straight from the video, or via a 2D staging canvas: some engines upload an
     empty texture from a video element (measured: WebKit on Windows; a risk on older Safari). The
     composited picture is checked once (a few pixels inside his body must be opaque) before the
     canvas is ever shown: direct upload, then staged, then the poster (fail). Never a blank mascot. */
  let upload: "direct" | "staged" = "direct";
  let verified = false; // an upload path has produced a real picture
  let checkNext = true; // the first frame after every clip switch is checked too (a paused, seeked
  // frame can still be empty on such engines: then the previous picture, the same pose, stays)
  let badSince = 0; // when this upload path first showed an empty frame of a playing video
  let staging: CanvasRenderingContext2D | null = null;
  const PROBES = [
    [300, 220],
    [300, 300],
    [280, 420],
    [320, 150],
  ] as const; // GL coordinates (origin bottom left) of his trousers, hoodie and chest in the reading pose
  const hasMascot = () => {
    if (!gl) return false;
    const px = new Uint8Array(4);
    return PROBES.some(([x, y]) => {
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return px[3] > 0;
    });
  };
  const drawVideo = () => {
    if (!gl || !cur) return false;
    const v = V[cur];
    if (v.readyState < 2) return false;
    if (upload === "direct") gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
    else {
      if (!staging) {
        const c = document.createElement("canvas");
        c.width = VM.width;
        c.height = VM.height * 2 + VM.gap;
        staging = c.getContext("2d");
        if (!staging) {
          fail("no-2d-canvas");
          return false;
        }
      }
      staging.drawImage(v, 0, 0, staging.canvas.width, staging.canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, staging.canvas);
    }
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!verified || checkNext) {
      if (!hasMascot()) {
        // only frames of a playing video count as evidence that this upload path is broken
        // (1.5 s of playback per path: some engines present nothing for the first few hundred ms)
        const now = performance.now();
        if (!verified && !v.paused && !badSince) badSince = now;
        if (!verified && badSince && now - badSince > 1500) {
          badSince = 0;
          if (upload === "direct") upload = "staged";
          else fail("empty-video-frames");
        }
        return false;
      }
      verified = true;
      checkNext = false;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(glc, 0, 0, canvas.width, canvas.height);
    return true;
  };

  /* ---- head sprites: compressed in memory, decoded off the main thread on demand (LRU) ---- */
  const blob = new Map<string, Blob>();
  const bmp = new Map<string, ImageBitmap>();
  const decoding = new Set<string>();
  let scale = 1;
  const isHead = (n: string) => !n.startsWith("B");
  const want = (name: string | undefined) => {
    if (!name) return;
    const b = blob.get(name);
    if (!b) return;
    const have = bmp.get(name);
    if (have) {
      bmp.delete(name);
      bmp.set(name, have);
      return;
    }
    if (decoding.has(name)) return;
    decoding.add(name);
    const [w, h] = isHead(name) ? [HEAD_RECT.w, HEAD_RECT.h] : [600, 720];
    createImageBitmap(b, { resizeWidth: Math.max(1, Math.round(w * scale)), resizeHeight: Math.max(1, Math.round(h * scale)), resizeQuality: "high" })
      .then((bm) => {
        decoding.delete(name);
        if (destroyed) return bm.close();
        bmp.set(name, bm);
        while (bmp.size > CACHE_MAX) {
          const [k, old] = bmp.entries().next().value as [string, ImageBitmap];
          old.close();
          bmp.delete(k);
        }
      })
      .catch(() => decoding.delete(name));
  };
  const headName = (arm: HeadArmName, i: number) => arm + i;
  const bodyName = (k: number) => "B" + k;
  const abort = new AbortController();
  if (opts.tracking) {
    // after the videos: three packs (centre + body, left, right), each sliced back into its WebP files
    const names: Array<[string, [HeadPack, number]]> = [
      ...Array.from({ length: BODY_FRAMES }, (_, i): [string, [HeadPack, number]] => [bodyName(i), bodyRef(i)]),
      ...(["C", "V", "W"] as HeadArmName[]).flatMap((a) =>
        Array.from({ length: HEAD_ARMS[a].count }, (_, i): [string, [HeadPack, number]] => [headName(a, i), headRef(a, i)]),
      ),
    ];
    const loadPack = async (pack: HeadPack) => {
      const r = await fetch(HEAD_PACKS[pack], { signal: abort.signal });
      if (!r.ok) throw new Error(pack);
      const buf = await r.arrayBuffer();
      const off = PACK_OFFSETS[pack];
      if (buf.byteLength !== off[off.length - 1]) throw new Error(pack);
      names.forEach(([n, [p, i]]) => {
        if (p === pack) blob.set(n, new Blob([buf.slice(off[i], off[i + 1])], { type: "image/webp" }));
      });
    };
    const begin = () =>
      Promise.all((Object.keys(HEAD_PACKS) as HeadPack[]).map(loadPack))
        .then(() => {
          if (destroyed) return;
          headsReady = true;
          onEvent("tracking-ready");
        })
        .catch(() => undefined); // no sprites: he simply keeps reading (no tracking)
    const v = V.Pr;
    if (v.readyState >= 3) void begin();
    else {
      const go = () => void begin();
      v.addEventListener("canplaythrough", go, { once: true });
      listeners.push(() => v.removeEventListener("canplaythrough", go));
    }
  }

  /* ---- one source-frame step of the head (head mode) ---- */
  const step = () => {
    const want2 = target === "phone" ? "C" : armFor(target);
    if (S.arm !== want2) {
      // wrong arm: turn back to the front hub first, then switch
      if (S.idx > 0) {
        S.idx -= 1;
        S.dir = -1;
        return;
      }
      S.arm = want2;
      S.idx = 0;
      S.dir = 1;
    }
    if (target === "phone") {
      // face front, then hand over to the full-body phone video on P24
      if (S.idx > 0) {
        S.idx -= 1;
        S.dir = -1;
        return;
      }
      if (S.bk === 0) {
        S.mode = "full";
        S.arm = "P";
        S.idx = 0;
        S.dir = 1;
        fullSince = performance.now();
      }
      return;
    }
    const arm = HEAD_ARMS[S.arm as HeadArmName];
    const [a, b] = parkOf();
    const bl = arm.blink;
    if (S.trip === "out" && bl !== null) {
      if (S.idx === bl) S.trip = "back";
      else {
        S.dir = bl > S.idx ? 1 : -1;
        S.idx += S.dir;
        return;
      }
    }
    if (S.trip === "back") {
      if (S.idx >= a && S.idx <= b) {
        S.trip = null;
        S.nextBlink = performance.now() + BLINK_EVERY[0] + Math.random() * (BLINK_EVERY[1] - BLINK_EVERY[0]);
      } else {
        S.dir = S.idx < a ? 1 : -1;
        S.idx += S.dir;
        return;
      }
    }
    if (S.idx < a) S.dir = 1;
    else if (S.idx > b) S.dir = -1;
    else {
      if (S.seek && bl !== null) S.dir = bl > S.idx ? 1 : -1;
      if (S.idx >= b) S.dir = -1;
      else if (S.idx <= a) S.dir = 1;
    }
    S.idx = Math.max(0, Math.min(arm.count - 1, S.idx + S.dir));
  };
  const bodyStep = () => {
    // slow ping-pong breathing; heads home to body 0 (= P24) before the hand-over
    if (target === "phone") {
      if (S.bk > 0) S.bk -= 1;
      return;
    }
    if (S.bk >= BODY_FRAMES - 1) S.bdir = -1;
    else if (S.bk <= 0) S.bdir = 1;
    S.bk += S.bdir;
  };

  /* ---- full body (video): what the video shows drives S ---- */
  const videoTick = (now: number) => {
    if (pend) {
      if (V[pend.k].ready) activate(pend.k);
      else return; // hold the current picture until the next clip is on its frame
    }
    if (!cur) {
      switchTo("Pf", 0); // just arrived from head mode on P24
      return;
    }
    const f = vFrame[cur] ?? 0;
    const v = V[cur];
    if (cur === "T") {
      S.arm = "T";
      // a visitor arrives while he types: the clip types forward and then the same frames reversed
      // (frame k == frame 160 - k, measured 0.5-0.7 apart vs 1.6 for one frame step), so jump to the
      // mirrored frame and he finishes from there: no cut, and he turns to them seconds sooner. If
      // his thumbs had not started yet, nothing is published.
      const mid = (VM.frames.T - 1) / 2;
      // the current typing take is one continuous action (read, type, send, smile), not a mirrored clip, so the mirror cut stays off
      const TYPING_PALINDROME = false;
      if (TYPING_PALINDROME && target !== "phone" && !typingCut && f < mid - 2) {
        typingCut = true;
        if (!typingSent) publishSent = true;
        v.pause();
        v.ready = false;
        v.currentTime = (VM.frames.T - 1 - f + 0.5) / VM.fps;
        pend = { k: "T", f: VM.frames.T - 1 - f };
        return;
      }
      if (!typingSent && f >= VM.typing.start) {
        typingSent = true;
        onEvent("typing-start");
      }
      if (!publishSent && f >= VM.typing.publish) {
        publishSent = true;
        onEvent("publish");
      }
      // straight on into the laugh (it starts on this clip's last frame); the reading pose if the
      // laugh is not buffered yet, or if a visitor is waiting (he turns to them at once instead)
      const next: VideoKey = target === "phone" && V.X.readyState >= 2 ? "X" : "Pr";
      if (f >= VM.frames.T - 12) prepare(next, 0);
      if (f >= VM.frames.T - 1 || v.ended) {
        if (!publishSent) {
          publishSent = true;
          onEvent("publish");
        }
        if (next === "X") startLaugh();
        else {
          switchTo("Pr", 0);
          S.arm = "P";
        }
      } else play(v, 1);
      return;
    }
    if (cur === "X") {
      S.arm = "X";
      S.laughI = f;
      if (!likeSent && f >= LAUGH_LIKE) {
        likeSent = true;
        onEvent("like");
      }
      if (!othersSent && f >= LAUGH_OTHERS) {
        othersSent = true;
        onEvent("others-like");
      }
      if (f >= VM.frames.X - 12) prepare("Pr", 0);
      if (f >= VM.frames.X - 1 || v.ended) {
        switchTo("Pr", 0);
        S.arm = "P";
        onEvent("laugh-end");
      } else {
        // The laugh has no clean exit (no frame in it matches a reading pose), so a visitor who
        // arrives mid-laugh waits for its end. Shorten that wait without a cut: the browsing
        // before the laugh (0-2.6 s) and the settle after it (from 5.1 s) play faster, the laugh
        // itself only a little. Events still fire on the same frames.
        const rate = target === "phone" ? 1 : f < 64 ? 2 : f < 123 ? 1.25 : RETURN_RATE;
        play(v, rate);
      }
      return;
    }
    S.arm = "P";
    S.idx = cur === "Pf" ? f : LAST - f;
    const visitor = target !== "phone";
    if (cur === "Pf") {
      if (visitor) {
        // turn back now, from this exact frame
        v.pause();
        switchTo("Pr", LAST - S.idx);
        return;
      }
      const postDue = postWanted && S.idx >= READ && V.T.readyState >= 2;
      const laughDue = !postDue && laughWanted && S.idx >= READ && V.X.readyState >= 2;
      if (laughWanted) loadLaugh();
      if (S.idx >= LAST - 12) prepare(postDue ? "T" : laughDue ? "X" : "Pr", 0);
      if (S.idx >= LAST || v.ended) {
        if (postDue) {
          postWanted = false;
          typingSent = false;
          publishSent = false;
          typingCut = false;
          switchTo("T", 0);
        } else if (laughDue) {
          laughWanted = false;
          startLaugh();
        } else switchTo("Pr", 0);
        return;
      }
      play(v, S.idx < READ ? TRAVEL : 1);
      return;
    }
    // cur === "Pr": heading back towards P24
    if (visitor) {
      if (S.idx <= 8) {
        want(bodyName(0));
        want(headName("C", 0));
      }
      if (S.idx <= 0 || v.ended) {
        // on P24: hand over to head mode (the same picture)
        if (!bmp.has(bodyName(0)) || !bmp.has(headName("C", 0))) {
          v.pause();
          return;
        }
        v.pause();
        cur = null;
        S.mode = "head";
        S.arm = "C";
        S.idx = 0;
        S.dir = 1;
        S.bk = 0;
        S.bdir = 1;
        S.shown = "";
        return;
      }
      play(v, RETURN_RATE);
      return;
    }
    if (S.idx <= READ + 12) prepare("Pf", READ);
    if (S.idx <= READ) {
      switchTo("Pf", READ);
      return;
    }
    play(v, 1);
    void now;
  };

  const prefetch = () => {
    if (S.mode === "full") return; // the video buffers itself
    for (let k = 0; k < BODY_FRAMES; k += 1) want(bodyName(k)); // the body loop stays decoded
    const arm = S.arm as HeadArmName;
    for (let i = -3; i <= 8; i += 1) {
      const j = S.idx + i * (S.dir || 1);
      if (j >= 0 && j < HEAD_ARMS[arm].count) want(headName(arm, j));
    }
    const w = target === "phone" ? "C" : armFor(target);
    if (w !== arm) for (let i = 0; i < 8; i += 1) want(headName(w, i)); // the arm he is about to turn onto
  };

  const draw = () => {
    if (S.mode === "full") {
      if (!cur || !vFresh) return;
      vFresh = false;
      const key = cur + (vFrame[cur] ?? 0);
      if (key === S.shown) return;
      if (!drawVideo()) {
        vFresh = true; // try again next tick
        return;
      }
      S.shown = key;
    } else {
      const h = headName(S.arm as HeadArmName, S.idx);
      const b = bodyName(S.bk);
      const key = b + "|" + h;
      if (key === S.shown) return;
      const hb = bmp.get(h);
      const bb = bmp.get(b);
      if (!hb || !bb) {
        // not decoded yet: keep the previous picture for one tick
        want(h);
        want(b);
        return;
      }
      const k = canvas.width / 600;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bb, 0, 0, canvas.width, canvas.height);
      ctx.drawImage(hb, Math.round(HEAD_RECT.x * k), Math.round(HEAD_RECT.y * k), Math.round(HEAD_RECT.w * k), Math.round(HEAD_RECT.h * k));
      S.shown = key;
    }
    if (!firstShown) {
      firstShown = true;
      onEvent("first-frame");
    }
  };

  /** back on the phone for a while: release the decoded head and body pictures */
  const trim = (now: number) => {
    if (S.mode !== "full" || !bmp.size || now - fullSince < 8000) return;
    bmp.forEach((b) => b.close());
    bmp.clear();
  };

  const tick = (now: number) => {
    if (destroyed || failed) return;
    const dt = Math.min(100, Math.max(0, now - lastNow)) / 1000;
    lastNow = now;
    if (glBroken) {
      fail(glBroken);
      return;
    }
    if (!startedAt) startedAt = now;
    if (!firstShown && now - startedAt > FIRST_FRAME_TIMEOUT) {
      fail("first-frame-timeout");
      return;
    }
    if (pendingZone && now - pendingSince >= ZONE_DEBOUNCE) {
      setTarget(pendingZone);
      pendingZone = null;
    }
    // a resting cursor sends him back to his phone only after he has faced it that long: while he
    // still finishes typing or a laugh (no clean exit mid-clip) the visitor's wait does not count
    if (zone !== "phone" && !parked()) facingSince = now;
    if (zone !== "phone" && ((pointerIn && now - Math.max(lastMove, facingSince) > STILL_TO_PHONE) || (!pointerIn && leftAt && now - leftAt > LEAVE_TO_PHONE))) setTarget("phone");

    if (S.mode === "head" && !S.trip && HEAD_ARMS[S.arm as HeadArmName].blink !== null && parked()) {
      const bl = HEAD_ARMS[S.arm as HeadArmName].blink!;
      if (!S.nextBlink) S.nextBlink = now + BLINK_EVERY[0] + Math.random() * (BLINK_EVERY[1] - BLINK_EVERY[0]);
      else if (now > S.nextBlink) {
        if (Math.abs(S.idx - bl) <= 12) {
          S.trip = "out";
          S.seek = false;
        } else S.seek = true;
      }
    } else if (!parked() && !S.trip) S.nextBlink = 0;

    if (S.mode === "full") {
      S.acc = 0;
      videoTick(now);
    } else {
      const arm = HEAD_ARMS[S.arm as HeadArmName];
      let speed = 1;
      if (S.trip) speed = 1.5;
      else if (parked()) speed = arm.parkSpeed ?? 1;
      else speed = TRAVEL * (arm.speed[S.idx] ?? 1);
      S.acc += dt * BASE_FPS * speed;
      while (S.acc >= 1 && S.mode === "head") {
        S.acc -= 1;
        step();
      }
      if (S.mode === "head" && target === "phone" && S.idx <= 6) prepare("Pf", 0); // phone clip parked on P24, ready
      if (S.mode === "head") {
        S.bacc += dt * BASE_FPS * (target === "phone" ? 1 : BODY_SPEED);
        while (S.bacc >= 1) {
          S.bacc -= 1;
          bodyStep();
        }
      }
    }
    prefetch();
    draw();
    trim(now);
  };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    // the footage is 600 px wide: a bigger canvas only adds pixels to fill and copy on every frame
    // (a retina screen made it 4x the work), so the canvas never exceeds the footage's own size and
    // the browser scales it to the box
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const fit = Math.min(1, 600 / Math.max(1, r.width * dpr));
    const w = Math.round(r.width * dpr * fit);
    const h = Math.round(r.height * dpr * fit);
    if (w === canvas.width && h === canvas.height) return;
    canvas.width = w;
    canvas.height = h;
    const s = Math.min(1, w / 600);
    if (s !== scale) {
      scale = s;
      bmp.forEach((b) => b.close());
      bmp.clear();
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    S.shown = "";
    vFresh = true;
    draw();
  };

  // start on the reading pose that the entrance and the poster end on (P95 = Pr frame 0)
  resize();
  switchTo("Pr", 0);

  return {
    tick,
    setActive(on) {
      active = on;
      if (!on) (Object.values(V) as Clip[]).forEach((v) => v.pause());
      lastNow = performance.now();
    },
    pointer(nx, timeStamp) {
      if (!opts.tracking || !headsReady || failed) return;
      lastMove = performance.now();
      pointerIn = true;
      leftAt = 0;
      const curZ = zone === "phone" ? "centre" : zone;
      const z: Zone = nx < -ZONE_IN || (curZ === "left" && nx < -ZONE_OUT) ? "left" : nx > ZONE_IN || (curZ === "right" && nx > ZONE_OUT) ? "right" : "centre";
      if (z === zone) {
        pendingZone = null;
        return;
      }
      if (z !== pendingZone) {
        pendingZone = z;
        pendingSince = Math.min(timeStamp, performance.now());
      }
    },
    pointerLeave() {
      pointerIn = false;
      leftAt = performance.now();
      pendingZone = null;
    },
    requestLaugh() {
      laughWanted = true;
      loadLaugh();
    },
    requestPost() {
      postWanted = true;
      load("T");
      loadLaugh(); // the reaction that follows
    },
    isReading: () => !failed && target === "phone" && S.mode === "full" && S.arm === "P" && !laughWanted && !postWanted && (cur === "Pf" || cur === "Pr") && S.idx >= READ,
    calm() {
      if (cur !== "T" && cur !== "X") return;
      if (cur === "T") {
        if (!typingSent) {
          typingSent = true;
          onEvent("typing-start");
        }
        if (!publishSent) {
          publishSent = true;
          onEvent("publish");
        }
      } else {
        if (!likeSent) {
          likeSent = true;
          onEvent("like");
        }
        if (!othersSent) {
          othersSent = true;
          onEvent("others-like");
        }
        onEvent("laugh-end");
      }
      V[cur].pause();
      switchTo("Pr", 0);
      S.arm = "P";
    },
    activity: () => {
      if (S.arm === "X") return "laugh";
      if (S.arm === "T") return "typing";
      if (S.mode === "full") return target === "phone" ? "phone" : "turning";
      if (target === "phone") return "turning";
      return { C: "centre", V: "left", W: "right" }[S.arm as HeadArmName] ?? "turning";
    },
    resize,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      abort.abort();
      listeners.forEach((fn) => fn());
      glc.removeEventListener("webglcontextlost", onLost);
      (Object.values(V) as Clip[]).forEach((v) => {
        v.pause();
        v.removeAttribute("src");
        v.load();
        v.remove();
      });
      bmp.forEach((b) => b.close());
      bmp.clear();
      blob.clear();
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
