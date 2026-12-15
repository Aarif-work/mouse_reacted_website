import type { BunnyPreparedAssets } from './bunnyAssets';
import {
  IMAGE_ASPECT,
  LEFT_EYE_SPEC,
  RIGHT_EYE_SPEC,
} from './bunnyRigConfig';

export interface ImageScreenRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function getImageScreenRect(
  viewportWidth: number,
  viewportHeight: number
): ImageScreenRect {
  let height = viewportHeight;
  let width = height * IMAGE_ASPECT;

  const bunnyPixelWidth = width * 0.3;
  if (bunnyPixelWidth > viewportWidth * 0.78) {
    const factor = (viewportWidth * 0.78) / bunnyPixelWidth;
    width *= factor;
    height *= factor;
  }

  return {
    left: (viewportWidth - width) * 0.5,
    top: (viewportHeight - height) * 0.5,
    width,
    height,
  };
}

const VERTEX_SHADER = `#version 300 es
precision highp float;

const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);

out vec2 vScreenUv;

void main() {
  vec2 p = POS[gl_VertexID];
  vScreenUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vScreenUv;
out vec4 fragColor;

uniform sampler2D uSourceTex;
uniform sampler2D uLeftIrisTex;
uniform sampler2D uRightIrisTex;
uniform sampler2D uEyeMaskTex;

uniform vec2 uEye;
uniform vec2 uHead;
uniform vec2 uScale;
uniform vec2 uOffset;
uniform float uHeaderLineY;
uniform float uPixelHeight;

const float ASPECT = 1.7777778;
const float IRIS_TEX_NORM_SCALE = 114.0 / 128.0;

const vec2 L_IRIS_CENTER = vec2(${LEFT_EYE_SPEC.center.x.toFixed(5)}, ${LEFT_EYE_SPEC.center.y.toFixed(5)});
const vec2 L_IRIS_RAD    = vec2(${LEFT_EYE_SPEC.rx.toFixed(5)}, ${LEFT_EYE_SPEC.ry.toFixed(5)});
const vec2 L_SOCK_CENTER = vec2(${LEFT_EYE_SPEC.socketCenter.x.toFixed(5)}, ${LEFT_EYE_SPEC.socketCenter.y.toFixed(5)});

const vec2 R_IRIS_CENTER = vec2(${RIGHT_EYE_SPEC.center.x.toFixed(5)}, ${RIGHT_EYE_SPEC.center.y.toFixed(5)});
const vec2 R_IRIS_RAD    = vec2(${RIGHT_EYE_SPEC.rx.toFixed(5)}, ${RIGHT_EYE_SPEC.ry.toFixed(5)});
const vec2 R_SOCK_CENTER = vec2(${RIGHT_EYE_SPEC.socketCenter.x.toFixed(5)}, ${RIGHT_EYE_SPEC.socketCenter.y.toFixed(5)});

float segmentField(vec2 p, vec2 a, vec2 b, vec2 rad) {
  vec2 pa = (p - a) / rad;
  vec2 ba = (b - a) / rad;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

vec2 computeHeadSourceUv(vec2 p, vec2 head) {
  float hMag = length(head);
  if (hMag < 0.0001) return p;

  float abovePocket = smoothstep(0.622, 0.558, p.y);
  float dLeftPaw = length((p - vec2(0.431, 0.642)) / vec2(0.044, 0.068));
  float dRightPaw = length((p - vec2(0.568, 0.652)) / vec2(0.044, 0.068));
  float pawLock = smoothstep(0.68, 1.15, dLeftPaw) * smoothstep(0.68, 1.15, dRightPaw);
  float floorAnchor = abovePocket * pawLock;

  vec2 headCenter = vec2(0.5045, 0.4980);
  vec2 relHead = (p - headCenter) / vec2(0.114, 0.165);
  float r2Head = dot(relHead, relHead);
  float headDome = pow(clamp(1.0 - r2Head, 0.0, 1.0), 0.72);

  vec2 relSnout = (p - vec2(0.5047, 0.5520)) / vec2(0.046, 0.056);
  float snoutDome = pow(clamp(1.0 - dot(relSnout, relSnout), 0.0, 1.0), 1.1);

  vec2 faceShift = vec2(
    head.x * (0.0138 * headDome + 0.0032 * snoutDome),
    head.y * (0.0168 * headDome + 0.0035 * snoutDome)
  ) * floorAnchor;

  float rollAngle = head.x * 0.044;
  vec2 neckPivot = vec2(0.5045, 0.5960);
  float rollMask = smoothstep(1.02, 0.25, r2Head) * floorAnchor;
  vec2 fromPivot = p - neckPivot;
  vec2 fromPivotAspect = vec2(fromPivot.x * ASPECT, fromPivot.y);
  float c = cos(-rollAngle * rollMask);
  float s = sin(-rollAngle * rollMask);
  vec2 rotAspect = vec2(
    fromPivotAspect.x * c - fromPivotAspect.y * s,
    fromPivotAspect.x * s + fromPivotAspect.y * c
  );
  vec2 rollDelta = (vec2(rotAspect.x / ASPECT, rotAspect.y) + neckPivot) - p;

  float topPin = smoothstep(0.014, 0.075, p.y);
  float dLeftEar = segmentField(p, vec2(0.456, 0.335), vec2(0.410, 0.068), vec2(0.056, 0.078));
  float dRightEar = segmentField(p, vec2(0.550, 0.340), vec2(0.594, 0.072), vec2(0.056, 0.078));
  float earField = max(smoothstep(1.25, 0.15, dLeftEar), smoothstep(1.25, 0.15, dRightEar));
  float earTipWeight = smoothstep(0.37, 0.09, p.y);
  float earWeight = earField * topPin * (0.35 + 0.65 * earTipWeight);

  vec2 earShift = vec2(
    -head.x * 0.0072 * earWeight,
    -head.y * 0.0068 * earWeight
  );

  return p - faceShift - earShift + rollDelta;
}

vec3 computeScleraColor(vec2 p, vec2 sockCenter, vec2 sockRad, bool isRightEye) {
  vec2 rel = (p - sockCenter) / sockRad;
  float r2 = clamp(dot(rel, rel), 0.0, 1.0);
  float z = sqrt(max(0.02, 1.0 - r2 * 0.72));

  vec3 normal = normalize(vec3(rel.x * 0.65, rel.y * 0.55, z));
  vec3 lightDir = normalize(vec3(0.42, -0.18, 0.89));
  float ndotl = clamp(dot(normal, lightDir), 0.0, 1.0);

  if (isRightEye) {
    vec3 shadowCol = vec3(0.67, 0.59, 0.59);
    vec3 litCol    = vec3(0.87, 0.81, 0.83);
    float sideGrad = smoothstep(-0.85, 0.75, rel.x);
    return mix(shadowCol, litCol, clamp(0.28 + 0.52 * ndotl + 0.28 * sideGrad, 0.0, 1.0));
  } else {
    vec3 shadowCol = vec3(0.56, 0.48, 0.48);
    vec3 litCol    = vec3(0.70, 0.63, 0.64);
    float sideGrad = smoothstep(-0.90, 0.80, rel.x);
    return mix(shadowCol, litCol, clamp(0.32 + 0.55 * ndotl + 0.15 * sideGrad, 0.0, 1.0));
  }
}

vec3 renderEye(
  vec3 baseColor,
  vec2 pHead,
  float socketAlpha,
  float socketAO,
  sampler2D irisTex,
  vec2 origIrisCenter,
  vec2 irisRad,
  vec2 sockCenter,
  vec2 eyeDir,
  bool isRightEye
) {
  if (socketAlpha <= 0.001) return baseColor;

  float dx;
  if (isRightEye) {
    dx = eyeDir.x >= 0.0 ? eyeDir.x * 0.0168 : eyeDir.x * 0.0102;
  } else {
    dx = eyeDir.x <= 0.0 ? eyeDir.x * 0.0168 : eyeDir.x * 0.0102;
  }
  float dy = eyeDir.y <= 0.0 ? eyeDir.y * 0.0195 : eyeDir.y * 0.0175;

  float gazeMag = length(eyeDir);
  float origIrisDist = length((pHead - origIrisCenter) / irisRad);
  float origIrisFootprint = smoothstep(1.24, 1.03, origIrisDist);

  vec2 sockRad = isRightEye ? vec2(0.027, 0.042) : vec2(0.028, 0.042);
  vec3 synthSclera = computeScleraColor(pHead, sockCenter, sockRad, isRightEye);
  vec3 scleraCol = mix(baseColor, synthSclera, origIrisFootprint);

  vec2 movedCenter = origIrisCenter + vec2(dx, dy);
  vec2 rel = (pHead - movedCenter) / irisRad;
  rel.x *= 1.0 + 0.09 * eyeDir.x * eyeDir.x;
  rel.y *= 1.0 + 0.07 * eyeDir.y * eyeDir.y;

  float irisDist = length(rel);
  vec3 eyeCol = scleraCol;

  if (irisDist < 1.06) {
    vec2 irisUv = vec2(0.5) + rel * (0.5 * IRIS_TEX_NORM_SCALE);
    vec4 irisSample = texture(irisTex, irisUv);

    float limbalDepth = 1.0 - 0.06 * smoothstep(0.72, 1.0, irisDist);
    eyeCol = mix(scleraCol, irisSample.rgb * limbalDepth, irisSample.a);

    vec2 glintPos = vec2(isRightEye ? 0.18 : 0.34, isRightEye ? -0.46 : -0.34) - eyeDir * 0.14;
    float glintDist = length(rel - glintPos);
    float subtleGlint = exp(-glintDist * glintDist * 28.0) * 0.14 * smoothstep(0.08, 0.45, gazeMag) * irisSample.a;
    eyeCol += vec3(subtleGlint);
  }

  float aoStrength = 0.24 * smoothstep(0.0, 0.22, gazeMag);
  eyeCol *= (1.0 - socketAO * aoStrength);

  return mix(baseColor, eyeCol, socketAlpha);
}

void main() {
  vec2 imgUv = (vScreenUv - uOffset) / uScale;
  vec2 clampedUv = clamp(imgUv, vec2(0.001), vec2(0.999));
  vec2 pHead = computeHeadSourceUv(clampedUv, uHead);
  pHead = clamp(pHead, vec2(0.001), vec2(0.999));

  vec3 color = texture(uSourceTex, pHead).rgb;

  vec4 eyeMask = texture(uEyeMaskTex, pHead);
  float leftAlpha = eyeMask.r;
  float rightAlpha = eyeMask.g;
  float socketAO = eyeMask.b;

  if (leftAlpha > 0.001) {
    color = renderEye(color, pHead, leftAlpha, socketAO, uLeftIrisTex, L_IRIS_CENTER, L_IRIS_RAD, L_SOCK_CENTER, uEye, false);
  }
  if (rightAlpha > 0.001) {
    color = renderEye(color, pHead, rightAlpha, socketAO, uRightIrisTex, R_IRIS_CENTER, R_IRIS_RAD, R_SOCK_CENTER, uEye, true);
  }

  fragColor = vec4(color, 1.0);
}
`;

export class BunnyWebGLRenderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private textures: WebGLTexture[] = [];

  private uEyeLoc: WebGLUniformLocation | null = null;
  private uHeadLoc: WebGLUniformLocation | null = null;
  private uScaleLoc: WebGLUniformLocation | null = null;
  private uOffsetLoc: WebGLUniformLocation | null = null;
  private uHeaderLineYLoc: WebGLUniformLocation | null = null;
  private uPixelHeightLoc: WebGLUniformLocation | null = null;

  private assets: BunnyPreparedAssets;
  private viewportWidth = 1;
  private viewportHeight = 1;
  private contextLost = false;

  constructor(canvas: HTMLCanvasElement, assets: BunnyPreparedAssets) {
    this.canvas = canvas;
    this.assets = assets;
    this.initWebGL();
  }

  public isReady(): boolean {
    return this.gl !== null && this.program !== null && !this.contextLost;
  }

  private compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error('Shader compile error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  private createTexture(
    gl: WebGL2RenderingContext,
    source: TexImageSource,
    unit: number,
    useMipmaps: boolean
  ): WebGLTexture | null {
    const tex = gl.createTexture();
    if (!tex) return null;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (useMipmaps) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    return tex;
  }

  public initWebGL(): boolean {
    const gl = this.canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    if (!gl) return false;

    const vs = this.compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = this.compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return false;

    const program = gl.createProgram();
    if (!program) return false;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      return false;
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const tSource = this.createTexture(gl, this.assets.sourceCanvas, 0, true);
    const tLeftIris = this.createTexture(gl, this.assets.leftIrisCanvas, 1, true);
    const tRightIris = this.createTexture(gl, this.assets.rightIrisCanvas, 2, true);
    const tEyeMask = this.createTexture(gl, this.assets.eyeMaskCanvas, 3, false);

    if (!tSource || !tLeftIris || !tRightIris || !tEyeMask) return false;

    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program, 'uSourceTex'), 0);
    gl.uniform1i(gl.getUniformLocation(program, 'uLeftIrisTex'), 1);
    gl.uniform1i(gl.getUniformLocation(program, 'uRightIrisTex'), 2);
    gl.uniform1i(gl.getUniformLocation(program, 'uEyeMaskTex'), 3);

    this.uEyeLoc = gl.getUniformLocation(program, 'uEye');
    this.uHeadLoc = gl.getUniformLocation(program, 'uHead');
    this.uScaleLoc = gl.getUniformLocation(program, 'uScale');
    this.uOffsetLoc = gl.getUniformLocation(program, 'uOffset');
    this.uHeaderLineYLoc = gl.getUniformLocation(program, 'uHeaderLineY');
    this.uPixelHeightLoc = gl.getUniformLocation(program, 'uPixelHeight');

    this.gl = gl;
    this.program = program;
    this.vao = vao;
    this.textures = [tSource, tLeftIris, tRightIris, tEyeMask];
    this.contextLost = false;
    return true;
  }

  public handleContextLost(): void {
    this.contextLost = true;
  }

  public handleContextRestored(): void {
    this.initWebGL();
    this.resize(this.viewportWidth, this.viewportHeight);
  }

  public resize(cssWidth: number, cssHeight: number): void {
    this.viewportWidth = Math.max(1, cssWidth);
    this.viewportHeight = Math.max(1, cssHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxW = Math.max(1, Math.round(this.viewportWidth * dpr));
    const pxH = Math.max(1, Math.round(this.viewportHeight * dpr));

    if (this.canvas.width !== pxW || this.canvas.height !== pxH) {
      this.canvas.width = pxW;
      this.canvas.height = pxH;
    }

    if (this.gl) {
      this.gl.viewport(0, 0, pxW, pxH);
    }
  }

  public render(
    eyeX: number,
    eyeY: number,
    headX: number,
    headY: number,
    headerHeightPx = 0
  ): void {
    const gl = this.gl;
    if (!gl || !this.program || this.contextLost) return;

    const rect = getImageScreenRect(this.viewportWidth, this.viewportHeight);
    const scaleX = rect.width / this.viewportWidth;
    const scaleY = rect.height / this.viewportHeight;
    const offsetX = rect.left / this.viewportWidth;
    const offsetY = rect.top / this.viewportHeight;
    const headerLineY = headerHeightPx > 0 ? headerHeightPx / this.viewportHeight : -1.0;

    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.uniform2f(this.uEyeLoc, eyeX, eyeY);
    gl.uniform2f(this.uHeadLoc, headX, headY);
    gl.uniform2f(this.uScaleLoc, scaleX, scaleY);
    gl.uniform2f(this.uOffsetLoc, offsetX, offsetY);
    gl.uniform1f(this.uHeaderLineYLoc, headerLineY);
    gl.uniform1f(this.uPixelHeightLoc, 1.0 / this.viewportHeight);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  public dispose(): void {
    const gl = this.gl;
    if (!gl) return;
    for (const tex of this.textures) {
      gl.deleteTexture(tex);
    }
    this.textures = [];
    if (this.vao) gl.deleteVertexArray(this.vao);
    if (this.program) gl.deleteProgram(this.program);
    this.vao = null;
    this.program = null;
    this.gl = null;
  }
}
