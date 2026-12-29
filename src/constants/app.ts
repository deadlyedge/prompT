import packageJson from '../../package.json'

// Application identity
export const APP_NAME = 'promp-t'
export const APP_VERSION = packageJson.version
export const APP_TAGLINE = 'View ComfyUI prompts and image metadata locally.'
export const APP_REPO_URL = 'https://github.com/deadlyedge/prompT'
export const APP_REPO_DISPLAY = 'github.com/deadlyedge/prompT'
export const APP_RELEASES_URL = `${APP_REPO_URL}/releases/latest`
export const APP_RELEASES_DISPLAY =
	'github.com/deadlyedge/prompT/releases/latest'
export const ARKE_REPO_URL = 'https://github.com/Koimsurai/Arke'
export const ARKE_REPO_DISPLAY = 'github.com/Koimsurai/Arke'
export const ARKE_SELECTION_EVENT = 'arke-selection'
export const WINDOWS_EXPLORER_SELECTION_EVENT = 'windows-explorer-selection'
export const FOLLOW_ERROR_EVENT = 'follow-error'

// Mirrors the main window size in src-tauri/tauri.conf.json.
export const DEFAULT_WINDOW_WIDTH = 800
export const DEFAULT_WINDOW_HEIGHT = 600

// Timing and cache limits
export const FEEDBACK_DURATION_MS = 5000
export const FOLDER_WATCH_DELAY_MS = 300
export const FOCUS_REFRESH_THROTTLE_MS = 750
export const IMAGE_CACHE_LIMIT = 3
export const IMAGE_CACHE_MAX_BYTES = 64 * 1024 * 1024
export const IMAGE_CACHE_MAX_ENTRY_BYTES = 16 * 1024 * 1024

// Navigation
export const NAVIGATION_DELTA_PREVIOUS = -1
export const NAVIGATION_DELTA_NEXT = 1
export const WHEEL_NAVIGATION_THRESHOLD = 40
export const WHEEL_GESTURE_IDLE_MS = 150
export const WHEEL_LINE_DELTA_PX = 16
export const WHEEL_PAGE_DELTA_PX = 400
export const WHEEL_DELTA_MODE_LINE = 1
export const WHEEL_DELTA_MODE_PAGE = 2
