mod arke;
mod follow;
mod windows_explorer;

use std::ffi::OsString;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, MutexGuard};
use tauri::{AppHandle, DragDropEvent, Emitter, Manager, Runtime, WindowEvent};
use tauri_plugin_fs::FsExt;

use crate::follow::SelectionWatch;

const MAIN_WINDOW: &str = "main";
const OPEN_PATH_EVENT: &str = "open-path";

// Path handed over by the OS, kept until the frontend reads it.
struct OpenPathState(Mutex<Option<String>>);

// Directory dynamically allowed on the fs scope, so switching folders can
// revoke the previous one instead of letting the scope grow forever.
struct AllowedDirectory(Mutex<Option<PathBuf>>);

// One selection poller per followed file manager.
struct FollowState {
    arke: Arc<SelectionWatch>,
    windows_explorer: Arc<SelectionWatch>,
}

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

// Allows the file's parent directory and revokes the previously allowed one,
// so the dynamic scope only covers the folder currently shown.
pub(crate) fn allow_parent_directory<R: Runtime, T: Manager<R>>(manager: &T, path: &Path) {
    let Some(parent) = path.parent() else {
        return;
    };
    let scope = manager.fs_scope();
    let previous = match manager.try_state::<AllowedDirectory>() {
        Some(state) => {
            let mut current = lock(&state.0);
            if current.as_deref() == Some(parent) {
                return;
            }
            current.replace(parent.to_path_buf())
        }
        None => None,
    };
    if let Some(previous) = previous {
        let _ = scope.forbid_directory(previous, false);
    }
    let _ = scope.allow_directory(parent, false);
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
        .setup(|app| {
            app.manage(OpenPathState(Mutex::new(None)));
            app.manage(AllowedDirectory(Mutex::new(None)));
            app.manage(FollowState {
                arke: Arc::new(arke::watch()),
                windows_explorer: Arc::new(windows_explorer::watch()),
            });
            let cwd = std::env::current_dir().unwrap_or_default();
            let args = std::env::args_os().skip(1);
            if let Some(path) = first_file_argument(&cwd, args) {
                store_open_path(app.handle(), &path);
            }
            // The window starts hidden so the frontend can restore its bounds before
            // showing it; show it anyway if the frontend never gets that far.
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
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            path_is_file,
            initial_open_path,
            set_arke_watch,
            set_windows_explorer_watch
        ])
        .on_window_event(|window, event| {
            if let WindowEvent::DragDrop(DragDropEvent::Drop { paths, .. }) = event
                && let Some(path) = paths.first()
                && path.is_file()
            {
                allow_parent_directory(window, path);
            }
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
