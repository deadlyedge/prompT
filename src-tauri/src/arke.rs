use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use serde_json::Value;
use tauri::{AppHandle, Emitter, Runtime};

use crate::{allow_parent_directory, lock};

pub const SELECTION_EVENT: &str = "arke-selection";

const STATE_REQUEST: &str = r#"{"v":1,"cmd":"state"}"#;
const POLL_INTERVAL: Duration = Duration::from_millis(500);
const ARKE_EXECUTABLE: &str = "arke";
#[cfg(windows)]
const ARKE_WINDOW_CLASS: &str = "ArkeWindow";
#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;
#[cfg(windows)]
const MAX_PROCESS_PATH: u32 = 32768;

// Polls Arke's integration API while the window is pinned on top and tells the
// frontend which file is selected in Arke's active pane.
#[derive(Default)]
pub struct ArkeWatch {
    enabled: AtomicBool,
    started: AtomicBool,
    last_path: Mutex<Option<String>>,
}

impl ArkeWatch {
    pub fn set_enabled<R: Runtime>(self: &Arc<Self>, app: &AppHandle<R>, enabled: bool) {
        self.enabled.store(enabled, Ordering::Relaxed);
        if !enabled {
            // Forget the last selection so turning the follow back on re-emits it.
            *lock(&self.last_path) = None;
            return;
        }
        if self.started.swap(true, Ordering::Relaxed) {
            return;
        }
        let watch = Arc::clone(self);
        let app = app.clone();
        let _ = std::thread::Builder::new()
            .name("arke-watch".to_owned())
            .spawn(move || watch.run(app));
    }

    fn run<R: Runtime>(self: Arc<Self>, app: AppHandle<R>) {
        loop {
            if self.enabled.load(Ordering::Relaxed) {
                let selected = arke_selected_path();
                let changed = {
                    let mut last = lock(&self.last_path);
                    let changed = *last != selected;
                    if changed {
                        *last = selected.clone();
                    }
                    changed
                };
                if let (true, Some(path)) = (changed, selected) {
                    allow_parent_directory(&app, Path::new(&path));
                    let _ = app.emit(SELECTION_EVENT, path);
                }
            }
            std::thread::sleep(POLL_INTERVAL);
        }
    }
}

fn arke_selected_path() -> Option<String> {
    arke_selected_path_with(&arke_executable())
}

fn arke_selected_path_with(executable: &Path) -> Option<String> {
    let reply = arke_state_reply(executable)?;
    let state: Value = serde_json::from_slice(&reply).ok()?;
    active_selection_path(&state)
}

fn arke_executable() -> PathBuf {
    if let Some(path) = running_arke_executable() {
        return path;
    }
    PathBuf::from(format!("{ARKE_EXECUTABLE}{}", std::env::consts::EXE_SUFFIX))
}

// Arke's CLI only answers from a running Arke, so prefer the executable behind
// Arke's own window over a PATH lookup.
fn running_arke_executable() -> Option<PathBuf> {
    #[cfg(windows)]
    {
        running_arke_executable_win32()
    }
    #[cfg(not(windows))]
    {
        None
    }
}

#[cfg(windows)]
fn running_arke_executable_win32() -> Option<PathBuf> {
    use std::ffi::OsString;
    use std::os::windows::ffi::OsStringExt;
    use windows_sys::Win32::Foundation::CloseHandle;
    use windows_sys::Win32::System::Threading::{
        OpenProcess, PROCESS_NAME_WIN32, PROCESS_QUERY_LIMITED_INFORMATION,
        QueryFullProcessImageNameW,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::{FindWindowW, GetWindowThreadProcessId};

    let class_name: Vec<u16> = ARKE_WINDOW_CLASS.encode_utf16().chain(Some(0)).collect();
    // SAFETY: class_name is NUL terminated and the window name is a null pointer.
    let window = unsafe { FindWindowW(class_name.as_ptr(), std::ptr::null()) };
    if window.is_null() {
        return None;
    }
    let mut process_id = 0u32;
    // SAFETY: window is a valid HWND and process_id points at a live u32.
    unsafe { GetWindowThreadProcessId(window, &mut process_id) };
    if process_id == 0 {
        return None;
    }
    // SAFETY: OpenProcess takes no pointers.
    let process = unsafe { OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, process_id) };
    if process.is_null() {
        return None;
    }
    let mut buffer = vec![0u16; MAX_PROCESS_PATH as usize];
    let mut size = MAX_PROCESS_PATH;
    // SAFETY: buffer holds MAX_PROCESS_PATH UTF-16 units and size is its length.
    let ok = unsafe {
        QueryFullProcessImageNameW(process, PROCESS_NAME_WIN32, buffer.as_mut_ptr(), &mut size)
    };
    // SAFETY: process is an open handle that is closed here exactly once.
    unsafe { CloseHandle(process) };
    if ok == 0 || size == 0 {
        return None;
    }
    buffer.truncate(size as usize);
    Some(PathBuf::from(OsString::from_wide(&buffer)))
}

fn arke_state_reply(executable: &Path) -> Option<Vec<u8>> {
    let mut command = Command::new(executable);
    command
        .args(["--api", "-"])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        // A GUI-subsystem app spawning a console app would flash a console window.
        command.creation_flags(CREATE_NO_WINDOW);
    }
    let mut child = command.spawn().ok()?;
    if let Some(mut stdin) = child.stdin.take() {
        let _ = stdin.write_all(STATE_REQUEST.as_bytes());
    }
    let output = child.wait_with_output().ok()?;
    if !output.status.success() {
        return None;
    }
    Some(output.stdout)
}

fn active_item(items: Option<&Value>) -> Option<&Value> {
    items?
        .as_array()?
        .iter()
        .find(|item| item.get("active").and_then(Value::as_bool) == Some(true))
}

// The selection of the active pane of the active tab of the active window.
fn active_selection_path(state: &Value) -> Option<String> {
    let window = active_item(state.get("windows"))?;
    let tab = active_item(window.get("tabs"))?;
    let pane = active_item(tab.get("panes"))?;
    let selection = pane.get("selection")?.as_array()?;
    selection.first()?.as_str().map(str::to_owned)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn reads_the_selection_of_the_active_pane() {
        let state = json!({
            "v": 1,
            "windows": [
                {
                    "active": true,
                    "tabs": [
                        {
                            "active": true,
                            "panes": [
                                {
                                    "active": true,
                                    "location": { "kind": "folder", "path": "D:\\Work" },
                                    "selection": ["D:\\Work\\a.png", "D:\\Work\\b.txt"]
                                },
                                {
                                    "active": false,
                                    "location": { "kind": "folder", "path": "E:\\Backup" },
                                    "selection": ["E:\\Backup\\c.png"]
                                }
                            ]
                        }
                    ]
                }
            ]
        });

        assert_eq!(
            active_selection_path(&state),
            Some("D:\\Work\\a.png".to_owned())
        );
    }

    #[test]
    fn ignores_states_without_a_selected_path() {
        assert_eq!(
            active_selection_path(&json!({ "v": 1, "windows": [] })),
            None
        );
        assert_eq!(active_selection_path(&json!({ "v": 1, "ok": false })), None);
        let no_selection = json!({
            "v": 1,
            "windows": [
                {
                    "active": true,
                    "tabs": [
                        {
                            "active": true,
                            "panes": [
                                { "active": true, "location": { "kind": "home" }, "selection": [] }
                            ]
                        }
                    ]
                }
            ]
        });
        assert_eq!(active_selection_path(&no_selection), None);
    }
}
