export interface Vec2 {
  x: number;
  y: number;
}

export interface IrisSpec {
  center: Vec2;
  rx: number;
  ry: number;
  socketCenter: Vec2;
  socketPoints: [number, number][];
}

export const BUNNY_IMAGE_URL = `${import.meta.env.BASE_URL}assets/aistudio/websitw_790e4d83.webp`;
export const BUNNY_DEMO_VIDEO_URL = `${import.meta.env.BASE_URL}assets/aistudio/Animate_bunny_gaze_sequence_2f62dbf8_57339ddb.mp4`;

export const IMAGE_ASPECT = 2720 / 1530; // Exact 16:9
export const SITE_BG_RGB = { r: 253, g: 237, b: 240 }; // #fdedf0

export const GAZE_ORIGIN_UV: Vec2 = { x: 0.5042, y: 0.5042 };

export const LEFT_EYE_SPEC: IrisSpec = {
  center: { x: 0.4562, y: 0.4945 },
  rx: 0.0215,
  ry: 0.0215 * IMAGE_ASPECT,
  socketCenter: { x: 0.4535, y: 0.492 },
  socketPoints: [
    [0.4252, 0.506],
    [0.4282, 0.4835],
    [0.4368, 0.4628],
    [0.4498, 0.4518],
    [0.464, 0.455],
    [0.4742, 0.4718],
    [0.4788, 0.495],
    [0.477, 0.5142],
    [0.4658, 0.527],
    [0.45, 0.528],
    [0.4348, 0.5195],
  ],
};

export const RIGHT_EYE_SPEC: IrisSpec = {
  center: { x: 0.5522, y: 0.514 },
  rx: 0.0205,
  ry: 0.0205 * IMAGE_ASPECT,
  socketCenter: { x: 0.557, y: 0.51 },
  socketPoints: [
    [0.5328, 0.517],
    [0.5358, 0.4912],
    [0.545, 0.473],
    [0.5585, 0.4692],
    [0.5718, 0.4788],
    [0.5812, 0.5015],
    [0.5838, 0.5275],
    [0.5782, 0.5388],
    [0.5642, 0.5452],
    [0.5488, 0.5435],
    [0.5368, 0.5325],
  ],
};

export const EYE_SMOOTH_TAU = 0.042;
export const HEAD_SMOOTH_TAU = 0.135;
