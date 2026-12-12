/**
 * Head-only cursor tracking and the autonomous phone / laugh video ("Mode E", approved 2026-12-07).
 * Generated from the prototype manifests (the prototype now lives in a local backup outside the repo: fplace-backups/release-cleanup-2026-12-07); edit with care.
 *
 * Images (WebP, 600x720 frame space, the same as every clip; packed, see HEAD_PACKS):
 *   body       the real idle body P24..P38 without the head (slow breathing loop)
 *   head c/v/w head sprites drawn at HEAD_RECT on the body's neck:
 *     c  centre: the real idle head P24..P42 (front, looking at the visitor; blink included)
 *     v  left:   turn-centre-left-v2 frames 0..26
 *     w  right:  turn-centre-right-v2 W0..30 + W114..184 + R99..131 (contains the blink)
 *   All three arms start on the same front-facing head (index 0 = the hub).
 * Video (public/video/mascot, H.264, stacked alpha: premultiplied colour in the top 720 rows,
 * a 16-row gap, alpha as grey in the bottom 720 rows; composited with WebGL):
 *   mascot-phone.mp4          Pf: P24 -> P95 (lowers the phone and reads)
 *   mascot-phone-reverse.mp4  Pr: the same, reversed (P95 -> P24)
 *   mascot-laugh-stacked.mp4  X: likes (finger on the screen) and laughs; starts and ends on P95
 *   mascot-typing-stacked.mp4 T: types and publishes (mascot-typing-clean, frames 0..160, sharpened
 *                             per frame to the laugh clip's level); starts and ends on idle frame 0, which
 *                             meets P95 (1.19) and the laugh's first frame (0.55): no cut
 * P24 + head c/000 on body/000 equals the real frame P24 (hand-off), and P95 equals the entrance's
 * last frame and the poster pose (measured 4.1 vs an ordinary frame step of 10-15).
 */
export const HEAD_RECT = {"x":221,"y":17,"w":300,"h":242} as const;
export const BODY_FRAMES = 15;

export type HeadArmName = "C" | "V" | "W";
export type HeadArm = {
  count: number;
  /** [first, last] frame of the held look (ping-pong) */
  park: readonly [number, number];
  /** the clip's own blink frame (visited from the hold every few seconds) */
  blink: number | null;
  /** playback speed inside the hold (slower for short holds) */
  parkSpeed: number | null;
  /** motion-adaptive speed per frame while turning (frames with little motion are passed faster) */
  speed: readonly number[];
};
export const HEAD_ARMS: Record<HeadArmName, HeadArm> = {
  // source frames: P24 P25 P26 P27 P28 P29 P30 P31 P32 P33 P34 P35 P36 P37 P38 P39 P40 P41 P42
  C: { count: 19, park: [0,18], blink: null, parkSpeed: null, speed: [4, 2.87, 3.25, 3.5, 3.25, 3.18, 3.14, 4, 4, 4, 4, 4, 4, 1.85, 1.01, 1, 1, 1, 1] },
  // source frames: V0 V1 V2 V3 V4 V5 V6 V7 V8 V9 V10 V11 V12 V13 V14 V15 V16 V17 V18 V19 V20 V21 V22 V23 V24 V25 V26
  V: { count: 27, park: [22,25], blink: 18, parkSpeed: 0.35, speed: [4, 4, 4, 4, 3.94, 3.5, 3.6, 2.76, 2.17, 2.58, 2.66, 2.48, 1.45, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
  // source frames: W0 W1 W2 W3 W4 W5 W6 W7 W8 W9 W10 W11 W12 W13 W14 W15 W16 W17 W18 W19 W20 W21 W22 W23 W24 W25 W26 W27 W28 W29 W30 W114 W115 W116 W117 W118 W119 W120 W121 W122 W123 W124 W125 W126 W127 W128 W129 W130 W131 W132 W133 W134 W135 W136 W137 W138 W139 W140 W141 W142 W143 W144 W145 W146 W147 W148 W149 W150 W151 W152 W153 W154 W155 W156 W157 W158 W159 W160 W161 W162 W163 W164 W165 W166 W167 W168 W169 W170 W171 W172 W173 W174 W175 W176 W177 W178 W179 W180 W181 W182 W183 W184 R99 R100 R101 R102 R103 R104 R105 R106 R107 R108 R109 R110 R111 R112 R113 R114 R115 R116 R117 R118 R119 R120 R121 R122 R123 R124 R125 R126 R127 R128 R129 R130 R131
  W: { count: 135, park: [46,126], blink: 130, parkSpeed: null, speed: [4, 3.6, 3.36, 3.45, 2.82, 1.82, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.14, 1.2, 1.28, 2.29, 4, 4, 2.73, 3.07, 3.85, 4, 3.4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 2.26, 1.3, 1, 1, 1, 1, 1, 1, 1, 1, 1.1, 1.94, 4, 3.47, 2.43, 1.61, 1.18, 1.01, 1, 1, 1, 1, 1, 1, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 1.2, 4, 4, 4, 4, 4, 2.31, 1.58, 1.04, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
};

export const PHONE_VIDEO = {
  fps: 24,
  width: 600,
  height: 720,
  gap: 16,
  frames: { Pf: 72, Pr: 72, X: 210, T: 210 },
  /** T frames: he starts typing (1.5 s) and taps send (4.6 s), then smiles and settles back to the
   *  idle pose (one 8.75 s green-screen take, bridged to the idle at both ends) */
  typing: { start: 36, publish: 114 },
  /** Pf frame where he reads (P50): the phone loop ping-pongs between this and the last frame */
  readingStart: 26,
  src: {
    Pf: "/video/mascot/mascot-phone.mp4",
    Pr: "/video/mascot/mascot-phone-reverse.mp4",
    X: "/video/mascot/mascot-laugh-stacked.mp4",
    T: "/video/mascot/mascot-typing-stacked.mp4",
  },
} as const;

/**
 * The sprites ship as three packs (public/img/mascot/mascot-head-*.pack: the WebP files byte for
 * byte, back to back; 3 requests instead of 196). OFFSETS[pack][i]..OFFSETS[pack][i+1] is frame i.
 *   centre: body 0..14, then centre head 0..18 · left: head 0..26 · right: head 0..134
 */
export const HEAD_PACKS = {
  centre: "/img/mascot/mascot-head-centre.pack",
  left: "/img/mascot/mascot-head-left.pack",
  right: "/img/mascot/mascot-head-right.pack",
} as const;
export type HeadPack = keyof typeof HEAD_PACKS;
export const PACK_OFFSETS: Record<HeadPack, readonly number[]> = {
  centre: [0, 39712, 79154, 118536, 157044, 195626, 234152, 272920, 311540, 350878, 389778, 428586, 467360, 506128, 544828, 583266, 602730, 622258, 641836, 661476, 680888, 700170, 720246, 739980, 759612, 779372, 798992, 818680, 838348, 858540, 878238, 897526, 916042, 934540, 952374],
  left: [0, 17150, 33958, 50692, 67472, 84632, 101790, 118930, 136058, 153292, 170306, 187962, 205604, 223116, 240034, 256808, 273444, 289746, 304864, 320456, 335062, 350204, 363864, 377682, 391258, 404840, 418210, 431770],
  right: [0, 17248, 34084, 51100, 67958, 85174, 102218, 119204, 136224, 153126, 169178, 185498, 201660, 218418, 234864, 251594, 267482, 284154, 300764, 316852, 332794, 349216, 365370, 381484, 397194, 413416, 429104, 444542, 459054, 474036, 488324, 502270, 515998, 530478, 544560, 558840, 573480, 588582, 603228, 618472, 633612, 649334, 665164, 681062, 696926, 712984, 728760, 744778, 760968, 777022, 792794, 808680, 824802, 841016, 857236, 873658, 890116, 906562, 923240, 939914, 956566, 973296, 990078, 1006760, 1023474, 1039676, 1055830, 1072100, 1088228, 1104584, 1120852, 1137106, 1153390, 1169622, 1186060, 1202432, 1218832, 1235102, 1251310, 1267174, 1283296, 1299554, 1315174, 1330466, 1345276, 1360152, 1374626, 1389258, 1403498, 1417874, 1432236, 1446582, 1460936, 1475268, 1489490, 1503630, 1517940, 1532808, 1547278, 1561808, 1576204, 1591054, 1605430, 1621244, 1637092, 1652740, 1668500, 1684172, 1700034, 1716006, 1731518, 1747248, 1763070, 1778798, 1794664, 1810478, 1826418, 1842114, 1857874, 1873664, 1889610, 1905370, 1920966, 1936528, 1952208, 1967554, 1982968, 1997700, 2013306, 2028062, 2042142, 2056068, 2070362, 2084472, 2098536, 2112614],
};
/** where a sprite lives: [pack, index inside the pack] */
export const bodyRef = (i: number): [HeadPack, number] => ["centre", i];
export const headRef = (arm: HeadArmName, i: number): [HeadPack, number] =>
  arm === "C" ? ["centre", BODY_FRAMES + i] : arm === "V" ? ["left", i] : ["right", i];
