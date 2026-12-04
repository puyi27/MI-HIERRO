import { SVGPathCommander } from "svg-path-commander";

const DEFAULT_SIZE_MM = 100;
const MIN_SIZE_MM = 10;
const MAX_SIZE_MM = 1000;
const ARTBOARD_SIZE = 1000;
const LAYER = "MI_HIERRO";
const LINEAR_UNITS_MILLIMETERS = 4;
const SAMPLE_STEP = 3;
const MIN_SAMPLES = 24;
const MAX_SAMPLES = 600;
const EPSILON = 0.005;

interface Matrix {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

interface Point {
  x: number;
  y: number;
}

export interface LaserDxfOptions {
  sizeMm?: number;
}

const IDENTITY: Matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

function compose(outer: Matrix, inner: Matrix): Matrix {
  return {
    a: outer.a * inner.a + outer.c * inner.b,
    b: outer.b * inner.a + outer.d * inner.b,
    c: outer.a * inner.c + outer.c * inner.d,
    d: outer.b * inner.c + outer.d * inner.d,
    e: outer.a * inner.e + outer.c * inner.f + outer.e,
    f: outer.b * inner.e + outer.d * inner.f + outer.f,
  };
}

function transformMatrix(name: string, values: number[]): Matrix {
  if (name === "translate") {
    const [x = 0, y = 0] = values;
    return { ...IDENTITY, e: x, f: y };
  }
  if (name === "scale") {
    const [x = 1, y = x] = values;
    return { ...IDENTITY, a: x, d: y };
  }
  if (name === "matrix" && values.length >= 6) {
    const [a, b, c, d, e, f] = values;
    return { a, b, c, d, e, f };
  }
  if (name === "rotate") {
    const radians = ((values[0] ?? 0) * Math.PI) / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    const centerX = values[1] ?? 0;
    const centerY = values[2] ?? 0;
    const rotation: Matrix = { a: cos, b: sin, c: -sin, d: cos, e: 0, f: 0 };
    return compose({ ...IDENTITY, e: centerX, f: centerY }, compose(rotation, { ...IDENTITY, e: -centerX, f: -centerY }));
  }
  if (name === "skewx") {
    return { ...IDENTITY, c: Math.tan(((values[0] ?? 0) * Math.PI) / 180) };
  }
  if (name === "skewy") {
    return { ...IDENTITY, b: Math.tan(((values[0] ?? 0) * Math.PI) / 180) };
  }
  return IDENTITY;
}

function parseTransform(source: string | null): Matrix {
  if (!source) return IDENTITY;
  const pattern = /([a-zA-Z]+)\(([^)]*)\)/g;
  let matrix = IDENTITY;
  let match: RegExpExecArray | null = pattern.exec(source);
  while (match) {
    const values = match[2]
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number);
    matrix = compose(matrix, transformMatrix(match[1].toLowerCase(), values));
    match = pattern.exec(source);
  }
  return matrix;
}

function applyMatrix(point: Point, matrix: Matrix): Point {
  return {
    x: matrix.a * point.x + matrix.c * point.y + matrix.e,
    y: matrix.b * point.x + matrix.d * point.y + matrix.f,
  };
}

function attributeOf(tag: string, name: string): string | null {
  const match = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return match ? match[1] : null;
}

function samplePath(source: string): Point[] {
  const commander = new SVGPathCommander(source, { round: 2 });
  const length = commander.getTotalLength();
  if (!Number.isFinite(length) || length <= 0) return [];
  const steps = Math.min(MAX_SAMPLES, Math.max(MIN_SAMPLES, Math.ceil(length / SAMPLE_STEP)));
  const points: Point[] = [];
  for (let index = 0; index <= steps; index += 1) {
    points.push(commander.getPointAtLength((length * index) / steps));
  }
  return points;
}

function distinctPoints(points: Point[]): Point[] {
  const distinct: Point[] = [];
  for (const point of points) {
    const previous = distinct[distinct.length - 1];
    if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) <= EPSILON) continue;
    distinct.push(point);
  }
  if (distinct.length > 3) {
    const first = distinct[0];
    const last = distinct[distinct.length - 1];
    if (Math.hypot(first.x - last.x, first.y - last.y) <= EPSILON * 2) distinct.pop();
  }
  return distinct;
}

function formatValue(value: number): string {
  return value.toFixed(3);
}

function polylineEntity(points: Point[]): string {
  const rows: string[] = ["0", "LWPOLYLINE", "8", LAYER, "100", "AcDbEntity", "100", "AcDbPolyline", "90", String(points.length), "70", "1"];
  for (const point of points) {
    rows.push("10", formatValue(point.x), "20", formatValue(point.y));
  }
  return `${rows.join("\n")}\n`;
}

export function buildLaserDxf(svg: string, options: LaserDxfOptions = {}): string {
  const requested = options.sizeMm ?? DEFAULT_SIZE_MM;
  const sizeMm = Math.max(MIN_SIZE_MM, Math.min(MAX_SIZE_MM, requested));
  const unit = sizeMm / ARTBOARD_SIZE;
  const rootMatrix = parseTransform(/<g\b[^>]*\btransform="([^"]*)"/.exec(svg)?.[1] ?? null);
  const tags = svg.match(/<path\b[^>]*\/?>/g) ?? [];
  const entities: string[] = [];

  for (const tag of tags) {
    const source = attributeOf(tag, "d");
    if (!source) continue;
    const matrix = compose(rootMatrix, parseTransform(attributeOf(tag, "transform")));
    const points = distinctPoints(samplePath(source).map((point) => applyMatrix(point, matrix)));
    if (points.length < 3) continue;
    const millimeters = points.map((point) => ({
      x: point.x * unit,
      y: sizeMm - point.y * unit,
    }));
    entities.push(polylineEntity(millimeters));
  }

  return [
    "0",
    "SECTION",
    "2",
    "HEADER",
    "9",
    "$ACADVER",
    "1",
    "AC1015",
    "9",
    "$INSUNITS",
    "70",
    String(LINEAR_UNITS_MILLIMETERS),
    "9",
    "$MEASUREMENT",
    "70",
    "1",
    "0",
    "ENDSEC",
    "0",
    "SECTION",
    "2",
    "ENTITIES",
    ...entities,
    "0",
    "ENDSEC",
    "0",
    "EOF",
    "",
  ].join("\n");
}
