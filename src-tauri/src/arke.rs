use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use serde_json::Value;
use tauri::{AppHandle, Emitter, Runtime};

use crate::{allow_parent_directory, lock};

pub const SELECTION_EVENT: &str = "arke-selection";

const POLL_INTERVAL: Duration = Duration::from_millis(500);

// Polls Arke's integration API while Follow Arke is on and tells the frontend
// which file is selected in Arke's active pane.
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
        #[cfg(windows)]
        let Some(watcher) = channel::open() else {
            return;
        };
        loop {
            std::thread::sleep(POLL_INTERVAL);
            if !self.enabled.load(Ordering::Relaxed) {
                continue;
            }
            #[cfg(windows)]
            let selected = channel::selected_path(watcher);
            #[cfg(not(windows))]
            let selected = None;
            self.handle_selection(&app, selected);
        }
    }

    fn handle_selection<R: Runtime>(&self, app: &AppHandle<R>, selected: Option<String>) {
        let changed = {
            let mut last = lock(&self.last_path);
            let changed = *last != selected;
            if changed {
                *last = selected.clone();
            }
            changed
        };
        if let (true, Some(path)) = (changed, selected) {
            allow_parent_directory(app, Path::new(&path));
            let _ = app.emit(SELECTION_EVENT, path);
        }
    }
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

// Arke's fast channel: a WM_COPYDATA request to Arke's window, with the reply
// delivered back as WM_COPYDATA. No process is started, so nothing flashes in
// the taskbar or in the mouse cursor. Arke's CLI channel is avoided on purpose.
#[cfg(windows)]
mod channel {
    use super::*;
    use windows_sys::Win32::Foundation::{HWND, LPARAM, LRESULT, WPARAM};
    use windows_sys::Win32::System::DataExchange::COPYDATASTRUCT;
    use windows_sys::Win32::System::LibraryLoader::GetModuleHandleW;
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        CreateWindowExW, DefWindowProcW, DispatchMessageW, FindWindowW, GetMessageW, HWND_MESSAGE,
        MSG, RegisterClassExW, SMTO_ABORTIFHUNG, SendMessageTimeoutW, WM_COPYDATA, WNDCLASSEXW,
    };

    const ARKE_WINDOW_CLASS: &str = "ArkeWindow";
    const STATE_REQUEST: &str = r#"{"v":1,"cmd":"state"}"#;
    const ARKE_MESSAGE_ID: usize = 0x454B_5241;
    const WATCHER_CLASS: &str = "PrompTArkeWatcher";
    const SEND_TIMEOUT_MS: u32 = 500;
    const MAX_REPLY_BYTES: usize = 4 * 1024 * 1024;

    // Reply buffer filled by the window procedure; one watcher runs per process.
    static REPLY: Mutex<Vec<u8>> = Mutex::new(Vec::new());
    static HAS_REPLY: AtomicBool = AtomicBool::new(false);

    #[derive(Clone, Copy)]
    pub struct Watcher(HWND);

    // Arke answers while handling the request, so the request needs a window
    // that pumps messages: a dedicated thread owns it, the poll loop stays free.
    pub fn open() -> Option<Watcher> {
        let (sender, receiver) = std::sync::mpsc::channel::<isize>();
        std::thread::Builder::new()
            .name("arke-channel".to_owned())
            .spawn(move || {
                let Some(window) = create_window() else {
                    return;
                };
                let _ = sender.send(window as isize);
                pump_messages();
            })
            .ok()?;
        let handle = receiver.recv_timeout(Duration::from_secs(2)).ok()?;
        if handle == 0 {
            return None;
        }
        Some(Watcher(handle as HWND))
    }

    pub fn selected_path(watcher: Watcher) -> Option<String> {
        let reply = request_state(watcher)?;
        let state: Value = serde_json::from_slice(&reply).ok()?;
        super::active_selection_path(&state)
    }

    fn request_state(watcher: Watcher) -> Option<Vec<u8>> {
        let class: Vec<u16> = ARKE_WINDOW_CLASS.encode_utf16().chain(Some(0)).collect();
        // SAFETY: class is NUL terminated and the window title is not matched.
        let arke_window = unsafe { FindWindowW(class.as_ptr(), std::ptr::null()) };
        if arke_window.is_null() {
            return None;
        }
        HAS_REPLY.store(false, Ordering::Release);
        let request = STATE_REQUEST.as_bytes();
        let data = COPYDATASTRUCT {
            dwData: ARKE_MESSAGE_ID,
            cbData: request.len() as u32,
            lpData: request.as_ptr() as *mut std::ffi::c_void,
        };
        let mut result: usize = 0;
        // SAFETY: the request buffer outlives the call, and the watcher window
        // receives Arke's reply on its own thread while this thread waits.
        let sent = unsafe {
            SendMessageTimeoutW(
                arke_window,
                WM_COPYDATA,
                watcher.0 as WPARAM,
                &data as *const COPYDATASTRUCT as LPARAM,
                SMTO_ABORTIFHUNG,
                SEND_TIMEOUT_MS,
                &mut result,
            )
        };
        if sent == 0 || !HAS_REPLY.swap(false, Ordering::AcqRel) {
            return None;
        }
        Some(lock(&REPLY).clone())
    }

    unsafe extern "system" fn watcher_proc(
        window: HWND,
        message: u32,
        wparam: WPARAM,
        lparam: LPARAM,
    ) -> LRESULT {
        if message == WM_COPYDATA {
            let data = lparam as *const COPYDATASTRUCT;
            if data.is_null() {
                return 1;
            }
            // SAFETY: WM_COPYDATA carries a COPYDATASTRUCT pointer in lParam.
            let data = unsafe { &*data };
            let length = data.cbData as usize;
            if data.dwData == ARKE_MESSAGE_ID && length <= MAX_REPLY_BYTES && !data.lpData.is_null()
            {
                // SAFETY: lpData holds cbData bytes while the message is handled.
                let bytes = unsafe { std::slice::from_raw_parts(data.lpData as *const u8, length) };
                let mut reply = lock(&REPLY);
                reply.clear();
                reply.extend_from_slice(bytes);
                HAS_REPLY.store(true, Ordering::Release);
            }
            return 1;
        }
        // SAFETY: forward everything else to the default window procedure.
        unsafe { DefWindowProcW(window, message, wparam, lparam) }
    }

    fn create_window() -> Option<HWND> {
        let class: Vec<u16> = WATCHER_CLASS.encode_utf16().chain(Some(0)).collect();
        // SAFETY: a null module name asks for the running executable's module.
        let instance = unsafe { GetModuleHandleW(std::ptr::null()) };
        let descriptor = WNDCLASSEXW {
            cbSize: std::mem::size_of::<WNDCLASSEXW>() as u32,
            style: 0,
            lpfnWndProc: Some(watcher_proc),
            cbClsExtra: 0,
            cbWndExtra: 0,
            hInstance: instance,
            hIcon: std::ptr::null_mut(),
            hCursor: std::ptr::null_mut(),
            hbrBackground: std::ptr::null_mut(),
            lpszMenuName: std::ptr::null(),
            lpszClassName: class.as_ptr(),
            hIconSm: std::ptr::null_mut(),
        };
        // SAFETY: descriptor and class name stay valid for both calls.
        unsafe {
            RegisterClassExW(&descriptor);
            let window = CreateWindowExW(
                0,
                class.as_ptr(),
                class.as_ptr(),
                0,
                0,
                0,
                0,
                0,
                HWND_MESSAGE,
                std::ptr::null_mut(),
                instance,
                std::ptr::null(),
            );
            if window.is_null() { None } else { Some(window) }
        }
    }

    fn pump_messages() {
        loop {
            let mut message = MSG::default();
            // SAFETY: message is a valid MSG buffer and this thread owns the window.
            let result = unsafe { GetMessageW(&mut message, std::ptr::null_mut(), 0, 0) };
            if result <= 0 {
                break;
            }
            // SAFETY: message was filled in by GetMessageW.
            unsafe { DispatchMessageW(&message) };
        }
    }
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
