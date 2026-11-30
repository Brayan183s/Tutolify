import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
export const HARNESS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const APP_DIR = path.resolve(HARNESS_DIR, process.env.APP_DIR || '../Tutolify');
export const appPath = (...parts) => path.join(APP_DIR, ...parts);
export const appFileURL = relative => pathToFileURL(appPath(relative)).href;
