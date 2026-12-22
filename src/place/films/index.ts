// The films made for the place look, by «format/episode». A new idea is a new file with its own objects and camera.
// @ts-expect-error a plain JavaScript film
import { create as middle } from "./middle.js";

export type Film = { canvas: HTMLCanvasElement; frame: (f: number, sub?: number) => HTMLCanvasElement };
export const FILMS: Record<string, (data: unknown) => Film> = { "middle/three": middle };
