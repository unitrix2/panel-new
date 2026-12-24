import { z } from "zod";
export const names = ["Destination", "Panel", "Link name plate", "Link panel"];
export const samples = [
  [
    "04167",
    "04168",
    "कानपुर सेन्ट्रल",
    "KANPUR CENTRAL",
    "उधना जं.",
    "UDHANA Jn.",
    "साप्ताहिक पर्व विशेष गाड़ी",
    "WEEKLY FESTIVAL SPECIAL TRAIN",
  ],
  [
    "12451",
    "12452",
    "कानपुर सेन्ट्रल",
    "KANPUR CENTRAL",
    "नई दिल्ली",
    "NEW DELHI",
    "श्रमशक्ति एक्सप्रेस",
    "SHRAMSHAKTI EXP.",
    "श्रमशक्ति एक्सप्रेस",
    "SHRAM SHAKTI EXP.",
  ],
  [
    "20452",
    "20451",
    "नई दिल्ली",
    "NEW DELHI",
    "सोगरिया",
    "SOGARIYA",
    "इ. सुपर. एक्सप्रेस",
    "INTERCITY SUPERFAST EXP.",
    "इन्टरसिटी सुपरफास्ट एक्सप्रेस",
    "INTERCITY SUPERFAST EXP.",
  ],
];
const photo = z.object({
  src: z.string().regex(/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/),
  name: z.string(),
  x: z.number(),
  y: z.number(),
  zoom: z.number().min(1),
  weight: z.number().positive(),
  brightness: z.number(),
  contrast: z.number(),
  saturation: z.number(),
  opacity: z.number(),
});
export type Photo = z.infer<typeof photo>;
export const background = z.object({
  images: z.array(photo),
  opacity: z.number(),
  blend: z.number(),
  visible: z.boolean(),
  brightness: z.number(),
  contrast: z.number(),
  saturation: z.number(),
});
export type Background = z.infer<typeof background>;
export const blankBg = (): Background => ({
  images: [],
  opacity: 18,
  blend: 25,
  visible: true,
  brightness: 100,
  contrast: 100,
  saturation: 100,
});
const nodeStyle = z
  .object({
    x: z.number(),
    y: z.number(),
    size: z.number(),
    wide: z.number(),
    height: z.number(),
    color: z.string().regex(/^#[0-9a-f]{6}$/i),
    font: z.string(),
    bold: z.boolean(),
    spacing: z.number(),
    angle: z.number(),
    hidden: z.boolean(),
    locked: z.boolean(),
    weight: z.number(),
    radius: z.number(),
    padding: z.number(),
    shape: z.enum(["fixed", "auto", "manual"]),
    align: z.enum(["start", "middle", "end"]),
    depth: z.number(),
    gap: z.number(),
    head: z.number(),
    text: z.string(),
    dash: z.number(),
    width: z.number(),
    opacity: z.number(),
    z: z.number(),
  })
  .partial();
export type Style = z.infer<typeof nodeStyle>;
export const initialLocks = {
  rows: true,
  columns: true,
  fonts: true,
  colors: true,
  arrow: true,
  center: true,
  equal: true,
  badges: true,
  reflow: true,
  sync: true,
  links: false,
  snap: false,
  languageGap: false,
};
export type Lock = keyof typeof initialLocks;
export const schema = z.object({
  version: z.literal(1),
  routes: z
    .array(z.array(z.string()).min(8))
    .min(3)
    .refine((a) => a.slice(1).every((r) => r.length >= 10)),
  head: z.array(z.string()).length(2),
  auto: z.boolean(),
  styles: z.record(z.string(), nodeStyle),
  locks: z.record(z.string(), z.boolean()),
  bg: z.array(background).length(8),
  ink: z.string().regex(/^#[0-9a-f]{6}$/i),
  size: z.number(),
  wide: z.number(),
  border: z.number(),
  bgSync: z.boolean(),
  qty: z.array(z.number()).length(7),
});
export type Project = z.infer<typeof schema>;
export const sample = (): Project => ({
  version: 1,
  routes: structuredClone(samples),
  head: ["कानपुर सेन्ट्रल - उधना जं0", "KANPUR CENTRAL - UDHANA Jn."],
  auto: true,
  styles: {},
  locks: { ...initialLocks },
  bg: Array.from({ length: 8 }, blankBg),
  ink: "#1b155f",
  size: 100,
  wide: 100,
  border: 2,
  bgSync: true,
  qty: Array(7).fill(1),
});
export type Part = {
  id: string;
  kind: "text" | "arrow" | "badge" | "curve" | "divider" | "background";
  role: string;
  row: number;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  value?: string;
  hi?: boolean;
  field?: [number, number];
  baseSize?: number;
  baseWide?: number;
  white?: boolean;
};
export const key = (mode: number, side: number, id: string) =>
  [mode, side, id].join(":");
export const bgIndex = (p: Project, m: number, s: number) =>
  m * 2 + (p.bgSync && m < 2 ? 0 : s);
export const height = (mode: number) => (mode % 2 ? 457 : 153);
export const clamp = (v: number, a: number, b: number) =>
  Math.min(b, Math.max(a, v));
export function checked(v: unknown) {
  const p = schema.parse(v);
  p.locks = { ...initialLocks, ...p.locks };
  return p;
}
