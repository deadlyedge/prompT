import { SUPPORTED_FORMAT_LABELS } from './formats'

// Feedback and error messages
export const FEEDBACK_KIND_SUCCESS = 'success'
export const FEEDBACK_KIND_ERROR = 'error'
export const FEEDBACK_COPIED = 'Copied'
export const FEEDBACK_FAILED = 'Failed'
export const FEEDBACK_NO_WORKFLOW = 'No Comfy workflow data'
export const FEEDBACK_ALWAYS_ON_TOP_FAILED = 'Failed to set always on top'
export const FEEDBACK_FOLLOW_ARKE_FAILED = 'Failed to follow the Arke selection'
export const FEEDBACK_FOLLOW_WINDOWS_EXPLORER_FAILED =
	'Failed to follow the Windows Explorer selection'
export const FEEDBACK_STAY_IN_TRAY_FAILED = 'Failed to keep running in the tray'
export const FEEDBACK_LAUNCH_AT_LOGIN_FAILED =
	'Failed to change launch at login'
export const FEEDBACK_TOGGLE_SHORTCUT_FAILED = 'Failed to register the shortcut'
export const FEEDBACK_OPEN_LINK_FAILED = 'Failed to open link'
export const FEEDBACK_UNSUPPORTED_FILE_TYPE = 'Unsupported file type'
export const FEEDBACK_FILE_NOT_FOUND = 'File not found'
export const ERROR_UNKNOWN = 'Unknown error'
export const ERROR_READ_FILE_PREFIX = 'Failed to read file'

// Accessibility labels
export const ARIA_COPY_PREFIX = 'Copy'
export const ARIA_OPEN_GITHUB = 'Open GitHub repository'
export const ARIA_OPEN_RELEASES = 'Open latest release'
export const ARIA_OPEN_ARKE_REPO = 'Open Arke repository'

// UI copy
export const EMPTY_VALUE = '—'
export const LOADING_TEXT = 'Loading...'
export const PANEL_TITLE_METADATA = 'Metadata'
export const PANEL_NO_METADATA = 'No metadata'
export const PANEL_SAVE_HINT_PREFIX =
	'No parameters or prompt data found. Save images using the ComfyUI'
export const PANEL_SAVE_HINT_NODE = 'basic_data_handling/save_IMAGE_to_file'
export const PANEL_SAVE_HINT_SUFFIX = 'node to store the optimized prompt.'
export const PANEL_DROP_TITLE = 'Drop your image'
export const PANEL_DROP_HINT = `Supports ${SUPPORTED_FORMAT_LABELS.join(' / ')}`
export const PANEL_COPY_HINT = 'Click to copy'
export const PANEL_OPEN_HINT = 'Open in browser'
export const PANEL_FILENAME_LABEL = 'Filename'
export const PANEL_PATH_LABEL = 'Path'
export const PANEL_WORKFLOW_ROW_LABEL = 'Workflow + Prompt'
export const PANEL_WORKFLOW_ROW_VALUE = 'Copy ComfyUI workflow'
export const SETTINGS_TITLE = 'Settings'
export const SETTINGS_ALWAYS_ON_TOP_LABEL = 'Always on top'
export const SETTINGS_STAY_IN_TRAY_LABEL = 'Stay in system tray'
export const SETTINGS_STAY_IN_TRAY_HINT =
	'Closing the window hides it to the system tray; use the tray icon to show it again or quit.'
export const SETTINGS_LAUNCH_AT_LOGIN_LABEL = 'Launch at login'
export const SETTINGS_LAUNCH_AT_LOGIN_HINT =
	'Starts promp-t when you sign in. With Stay in system tray on, it starts hidden in the tray.'
export const SETTINGS_TOGGLE_SHORTCUT_LABEL = 'Toggle window shortcut'
export const SETTINGS_TOGGLE_SHORTCUT_HINT =
	'Shows or hides the window from anywhere. Click the shortcut to change it.'
export const SETTINGS_TOGGLE_SHORTCUT_RECORDING = 'Press a shortcut...'
export const SETTINGS_TOGGLE_SHORTCUT_RECORDING_HINT =
	'Press Ctrl, Alt, Shift, or Win plus a key. Esc cancels.'
export const SETTINGS_SHORTCUT_CHANGE_HINT = 'Click to change the shortcut'
export const SETTINGS_FOLLOW_ARKE_LABEL = 'Follow Arke'
export const SETTINGS_FOLLOW_ARKE_HINT =
	'Updates the image as you select files in Arke, a fast file manager for Windows.'
export const SETTINGS_FOLLOW_WINDOWS_EXPLORER_LABEL = 'Follow Windows Explorer'
export const SETTINGS_FOLLOW_WINDOWS_EXPLORER_HINT =
	'Updates the image as you select files in the foreground Windows Explorer window (Windows only).'
export const SETTINGS_REMEMBER_WINDOW_BOUNDS_LABEL =
	'Remember window position and size'
export const SETTINGS_REMEMBER_WINDOW_BOUNDS_HINT =
	'Saves the window position and size when closing the app and restores them on the next launch.'
export const SETTINGS_FIELDS_TITLE = 'Fields'
export const SETTINGS_ABOUT_TITLE = 'About'
export const SETTINGS_VERSION_LABEL = 'Version'
export const SETTINGS_GITHUB_LABEL = 'GitHub'
export const SETTINGS_RELEASES_LABEL = 'Latest release'
export const PREVIEW_FALLBACK_TEXT = 'Preview not available for this format'
export const PREVIEW_UNAVAILABLE_TEXT = 'Preview unavailable'

// Value formatting
export const BOOLEAN_TRUE_LABEL = 'Yes'
export const BOOLEAN_FALSE_LABEL = 'No'
export const MAX_DECIMAL_PLACES = 2
export const EXPOSURE_SECONDS_SUFFIX = 's'
export const F_NUMBER_PREFIX = 'f/'
export const FOCAL_LENGTH_SUFFIX = 'mm'
