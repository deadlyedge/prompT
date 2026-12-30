mod arke;
mod follow;
mod tray;
mod windows_explorer;

use std::ffi::OsString;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, MutexGuard};
use tauri::{AppHandle, DragDropEvent, Emitter, Manager, Runtime, WindowEvent};
use tauri_plugin_fs::FsExt;

use crate::follow::SelectionWatch;

pub(crate) const MAIN_WINDOW: &str = "main";
const OPEN_PATH_EVENT: &str = "open-path";

// Path handed over by the OS, kept until the frontend reads it.
struct OpenPathState(Mutex<Option<String>>);

// One selection poller per followed file manager.
struct FollowState {
    arke: Arc<SelectionWatch>,
    windows_explorer: Arc<SelectionWatch>,
}

// Set when the autostart entry launches the app with --hidden.
struct StartHiddenState(bool);

// Async so a stat on a slow network path does not block the main thread.
#[tauri::command(async)]
fn path_is_file(path: String) -> bool {
    Path::new(&path).is_file()
}

#[tauri::command]
fn initial_open_path(state: tauri::State<'_, OpenPathState>) -> Option<String> {
    lock(&state.0).clone()
}

// Sync commands stay ordered; channel failures are reported by the poll
// thread through the follow-error event instead of blocking the command.
#[tauri::command]
fn set_arke_watch(
    app: AppHandle,
    state: tauri::State<'_, FollowState>,
    enabled: bool,
) -> Result<(), String> {
    state.arke.set_enabled(&app, enabled, arke::open)
}

#[tauri::command]
fn set_windows_explorer_watch(
    app: AppHandle,
    state: tauri::State<'_, FollowState>,
    enabled: bool,
) -> Result<(), String> {
    state
        .windows_explorer
        .set_enabled(&app, enabled, windows_explorer::open)
}

// The tray state mirrors the frontend setting so repeated calls stay
// idempotent; failures leave the state untouched for the next attempt.
#[tauri::command]
fn set_tray_enabled(
    app: AppHandle,
    state: tauri::State<'_, tray::TrayState>,
    enabled: bool,
) -> Result<(), String> {
    if state.enabled() == enabled {
        return Ok(());
    }
    tray::set_tray_visible(&app, enabled)?;
    state.set_enabled(enabled);
    Ok(())
}

#[tauri::command]
fn set_autostart(app: AppHandle, enabled: bool) -> Result<(), String> {
    use tauri_plugin_autostart::ManagerExt;

    let manager = app.autolaunch();
    if enabled {
        manager.enable().map_err(|error| error.to_string())
    } else {
        manager.disable().map_err(|error| error.to_string())
    }
}

#[tauri::command]
fn autostart_enabled(app: AppHandle) -> Result<bool, String> {
    use tauri_plugin_autostart::ManagerExt;

    app.autolaunch()
        .is_enabled()
        .map_err(|error| error.to_string())
}

// The autostart entry passes --hidden so the window can stay in the tray.
#[tauri::command]
fn started_hidden(state: tauri::State<'_, StartHiddenState>) -> bool {
    state.0
}

// Registration is idempotent: the frontend calls this on mount, on every
// toggle, and when the user records a new shortcut. The new shortcut is
// registered before the old one is removed, so a conflict leaves the previous
// shortcut working and reports an error for the UI to roll back to.
#[tauri::command]
fn set_toggle_shortcut(
    app: AppHandle,
    state: tauri::State<'_, tray::ToggleShortcutState>,
    enabled: bool,
    accelerator: String,
) -> Result<(), String> {
    use tauri_plugin_global_shortcut::GlobalShortcutExt;

    let shortcuts = app.global_shortcut();
    let wanted = tray::parse_toggle_shortcut(&accelerator)?;
    let mut registered = lock(&state.0);
    if enabled {
        if *registered == Some(wanted) {
            return Ok(());
        }
        shortcuts
            .register(wanted)
            .map_err(|error| error.to_string())?;
        if let Some(previous) = *registered
            && shortcuts.is_registered(previous)
        {
            let _ = shortcuts.unregister(previous);
        }
        *registered = Some(wanted);
    } else if let Some(previous) = *registered {
        if shortcuts.is_registered(previous) {
            shortcuts
                .unregister(previous)
                .map_err(|error| error.to_string())?;
        }
        *registered = None;
    }
    Ok(())
}

pub(crate) fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(|error| error.into_inner())
}

fn resolve_argument(base: &Path, raw: OsString) -> PathBuf {
    let path = PathBuf::from(raw);
    if path.is_absolute() {
        return path;
    }
    base.join(path)
}

// File managers pass the opened file as the first positional argument.
// Arguments stay OS strings so non-UTF-8 paths are not dropped.
fn first_file_argument<I: IntoIterator<Item = OsString>>(base: &Path, args: I) -> Option<PathBuf> {
    args.into_iter()
        .filter(|arg| !arg.to_string_lossy().starts_with('-'))
        .map(|arg| resolve_argument(base, arg))
        .find(|path| path.is_file())
}

// The autostart entry passes --hidden; like other flags it is ignored when
// looking for a file argument.
fn has_hidden_flag<I: IntoIterator<Item = OsString>>(args: I) -> bool {
    args.into_iter().any(|arg| arg.to_str() == Some("--hidden"))
}

// Allows the file's parent directory on the dynamic scope. Tauri cannot remove
// an allowed entry again, and forbid_directory is permanent and wins over any
// later allow, so previously visited folders stay readable for the session.
pub(crate) fn allow_parent_directory<R: Runtime, T: Manager<R>>(manager: &T, path: &Path) {
    if let Some(parent) = path.parent() {
        let _ = manager.fs_scope().allow_directory(parent, false);
    }
}

fn store_open_path<R: Runtime>(app: &AppHandle<R>, path: &Path) {
    allow_parent_directory(app, path);
    let value = path.to_string_lossy().into_owned();
    if let Some(state) = app.try_state::<OpenPathState>() {
        *lock(&state.0) = Some(value.clone());
    }
    let _ = app.emit(OPEN_PATH_EVENT, value);
}

fn focus_main_window<R: Runtime>(app: &AppHandle<R>) {
    if let Some(window) = app.get_webview_window(MAIN_WINDOW) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, args, cwd| {
            // Relative paths are taken from the folder the second instance ran in.
            let args = args.into_iter().skip(1).map(OsString::from);
            if let Some(path) = first_file_argument(Path::new(&cwd), args) {
                store_open_path(app, &path);
            }
            focus_main_window(app);
        }))
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--hidden"]),
        ))
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    // Only the toggle shortcut is ever registered by the app.
                    if tray::is_shortcut_press(event.state) {
                        tray::toggle_main_window_from_shortcut(app);
                    }
                })
                .build(),
        )
        .setup(|app| {
            app.manage(OpenPathState(Mutex::new(None)));
            app.manage(FollowState {
                arke: Arc::new(arke::watch()),
                windows_explorer: Arc::new(windows_explorer::watch()),
            });
            app.manage(tray::TrayState::default());
            app.manage(tray::ToggleShortcutState::default());
            let start_hidden = has_hidden_flag(std::env::args_os().skip(1));
            app.manage(StartHiddenState(start_hidden));
            let cwd = std::env::current_dir().unwrap_or_default();
            let args = std::env::args_os().skip(1);
            if let Some(path) = first_file_argument(&cwd, args) {
                store_open_path(app.handle(), &path);
            }
            // The window starts hidden so the frontend can restore its bounds before
            // showing it; show it anyway if the frontend never gets that far. A
            // --hidden launch is meant to stay in the tray, so there is no fallback.
            if !start_hidden {
                let fallback = app.handle().clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(3));
                    if let Some(window) = fallback.get_webview_window(MAIN_WINDOW) {
                        let visible = window.is_visible().unwrap_or(true);
                        if !visible {
                            let _ = window.show();
                        }
                    }
                });
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            path_is_file,
            initial_open_path,
            set_arke_watch,
            set_windows_explorer_watch,
            set_tray_enabled,
            set_autostart,
            autostart_enabled,
            started_hidden,
            set_toggle_shortcut
        ])
        .on_window_event(|window, event| match event {
            WindowEvent::Resized(_) => {
                // Minimizing while staying in the tray hides the window instead,
                // so minimizing keeps the displayed image (unlike closing).
                if window.is_minimized().unwrap_or(false)
                    && window
                        .app_handle()
                        .try_state::<tray::TrayState>()
                        .is_some_and(|state| state.enabled())
                {
                    let _ = window.unminimize();
                    let _ = window.hide();
                }
            }
            WindowEvent::DragDrop(DragDropEvent::Drop { paths, .. }) => {
                if let Some(path) = paths.first()
                    && path.is_file()
                {
                    allow_parent_directory(window, path);
                }
            }
            _ => {}
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn picks_the_first_existing_positional_argument() {
        let path =
            std::env::temp_dir().join(format!("promp-t-first-arg-{}.png", std::process::id()));
        std::fs::write(&path, b"").unwrap();
        let missing = format!("promp-t-missing-{}.png", std::process::id());

        let args = vec![
            OsString::from("--flag"),
            OsString::from(missing),
            path.clone().into_os_string(),
        ];

        assert_eq!(first_file_argument(Path::new(""), args), Some(path.clone()));

        let _ = std::fs::remove_file(path);
    }

    #[test]
    fn detects_the_hidden_autostart_flag() {
        let args = vec![
            OsString::from("--flag"),
            OsString::from("--hidden"),
            OsString::from("image.png"),
        ];
        assert!(has_hidden_flag(args));
        assert!(!has_hidden_flag(vec![OsString::from("image.png")]));
    }

    #[test]
    fn resolves_relative_arguments_against_the_given_folder() {
        let base = std::env::temp_dir();
        let name = format!("promp-t-relative-{}.png", std::process::id());
        let path = base.join(&name);
        std::fs::write(&path, b"").unwrap();

        let args = vec![OsString::from(name)];

        assert_eq!(first_file_argument(&base, args), Some(path.clone()));

        let _ = std::fs::remove_file(path);
    }
}
