use crate::follow::{Poller, SelectionWatch};

pub const SELECTION_EVENT: &str = "windows-explorer-selection";

// Follow Windows Explorer: report the image selected in the foreground Explorer
// window while the setting is on.
pub fn watch() -> SelectionWatch {
    SelectionWatch::new(SELECTION_EVENT, "windows-explorer-watch")
}

#[cfg(windows)]
pub fn open() -> Option<Poller> {
    selection::open()
}

#[cfg(not(windows))]
pub fn open() -> Option<Poller> {
    None
}

// Explorer has no integration API, so the selection is read through Shell
// automation: the ShellWindows collection exposes one item per tab, each with
// the frame window handle, its folder view and the focused item in that view.
#[cfg(windows)]
mod selection {
    use std::ffi::c_void;
    use std::mem::ManuallyDrop;

    use windows::Win32::Foundation::HWND;
    use windows::Win32::System::Com::{
        CLSCTX_LOCAL_SERVER, COINIT_APARTMENTTHREADED, CoCreateInstance, CoInitializeEx, IDispatch,
        IServiceProvider,
    };
    use windows::Win32::System::Variant::{VARIANT, VARIANT_0, VARIANT_0_0, VARIANT_0_0_0, VT_I4};
    use windows::Win32::UI::Shell::{
        IShellBrowser, IShellFolderViewDual, IShellWindows, IWebBrowser2, SID_STopLevelBrowser,
        ShellWindows,
    };
    use windows::Win32::UI::WindowsAndMessaging::{
        GUITHREADINFO, GetClassNameW, GetForegroundWindow, GetGUIThreadInfo,
        GetWindowThreadProcessId, IsChild,
    };
    use windows::core::Interface;

    use crate::follow::Poller;

    const EXPLORER_WINDOW_CLASSES: [&str; 2] = ["CabinetWClass", "ExploreWClass"];

    pub fn open() -> Option<Poller> {
        let windows = collection()?;
        Some(Box::new(move || selected_path(&windows)))
    }

    // Shell automation is COM, so the polling thread needs its own apartment.
    pub(super) fn collection() -> Option<IShellWindows> {
        if unsafe { CoInitializeEx(None, COINIT_APARTMENTTHREADED) }.is_err() {
            return None;
        }
        unsafe { CoCreateInstance(&ShellWindows, None, CLSCTX_LOCAL_SERVER) }.ok()
    }

    pub(super) fn selected_path(windows: &IShellWindows) -> Option<String> {
        let frame = foreground_explorer_window()?;
        let focus = focused_window(frame);
        let count = unsafe { windows.Count() }.ok()?;
        let mut candidate: Option<IWebBrowser2> = None;
        let mut matches = 0;
        for index in 0..count {
            let Ok(dispatch) = (unsafe { windows.Item(&index_variant(index)) }) else {
                continue;
            };
            let Ok(browser) = dispatch.cast::<IWebBrowser2>() else {
                continue;
            };
            let Ok(hwnd) = (unsafe { browser.HWND() }) else {
                continue;
            };
            if hwnd.0 as *mut c_void != frame.0 {
                continue;
            }
            matches += 1;
            // Windows 11 tabs open one shell window per tab with the same frame
            // handle; only the view holding the keyboard focus is the active tab.
            if focus.is_some_and(|focus| view_contains_focus(&dispatch, focus)) {
                return focused_path(&browser);
            }
            if candidate.is_none() {
                candidate = Some(browser);
            }
        }
        if matches > 1 {
            return None;
        }
        // A single shell window needs no tab disambiguation.
        candidate.as_ref().and_then(focused_path)
    }

    fn foreground_explorer_window() -> Option<HWND> {
        let frame = unsafe { GetForegroundWindow() };
        if frame.0.is_null() {
            return None;
        }
        let mut buffer = [0u16; 64];
        let length = unsafe { GetClassNameW(frame, &mut buffer) };
        if length <= 0 {
            return None;
        }
        let name = String::from_utf16_lossy(&buffer[..length as usize]);
        is_explorer_window_class(&name).then_some(frame)
    }

    pub(super) fn is_explorer_window_class(name: &str) -> bool {
        EXPLORER_WINDOW_CLASSES.contains(&name)
    }

    // The focused control of the frame's UI thread lives inside the active tab.
    fn focused_window(frame: HWND) -> Option<HWND> {
        let thread = unsafe { GetWindowThreadProcessId(frame, None) };
        if thread == 0 {
            return None;
        }
        let mut info = GUITHREADINFO {
            cbSize: std::mem::size_of::<GUITHREADINFO>() as u32,
            ..Default::default()
        };
        unsafe { GetGUIThreadInfo(thread, &mut info) }.ok()?;
        (!info.hwndFocus.0.is_null()).then_some(info.hwndFocus)
    }

    fn view_contains_focus(dispatch: &IDispatch, focus: HWND) -> bool {
        let Some(view) = view_window(dispatch) else {
            return false;
        };
        // SAFETY: both handles come from live windows; IsChild only reads them.
        view == focus || unsafe { IsChild(view, focus).as_bool() }
    }

    fn view_window(dispatch: &IDispatch) -> Option<HWND> {
        let provider = dispatch.cast::<IServiceProvider>().ok()?;
        let browser =
            unsafe { provider.QueryService::<IShellBrowser>(&SID_STopLevelBrowser) }.ok()?;
        let view = unsafe { browser.QueryActiveShellView() }.ok()?;
        // IShellView derefs to IOleWindow for its view window handle.
        unsafe { view.GetWindow() }.ok()
    }

    fn focused_path(browser: &IWebBrowser2) -> Option<String> {
        let document = unsafe { browser.Document() }.ok()?;
        let view = document.cast::<IShellFolderViewDual>().ok()?;
        let item = unsafe { view.FocusedItem() }.ok()?;
        let path = unsafe { item.Path() }.ok()?;
        let path = path.to_string();
        (!path.is_empty()).then_some(path)
    }

    // IShellWindows::Item takes a VARIANT index; VT_I4 is the only field set.
    fn index_variant(index: i32) -> VARIANT {
        VARIANT {
            Anonymous: VARIANT_0 {
                Anonymous: ManuallyDrop::new(VARIANT_0_0 {
                    vt: VT_I4,
                    wReserved1: 0,
                    wReserved2: 0,
                    wReserved3: 0,
                    Anonymous: VARIANT_0_0_0 { lVal: index },
                }),
            },
        }
    }
}

#[cfg(all(test, windows))]
mod tests {
    use super::selection::is_explorer_window_class;

    #[test]
    fn recognizes_explorer_frame_window_classes() {
        assert!(is_explorer_window_class("CabinetWClass"));
        assert!(is_explorer_window_class("ExploreWClass"));
        assert!(!is_explorer_window_class("ArkeWindow"));
        assert!(!is_explorer_window_class("Chrome_WidgetWin_1"));
    }

    #[test]
    #[ignore = "needs a live foreground Explorer window"]
    fn reads_the_selected_file_from_explorer() {
        let image = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .unwrap()
            .join("data")
            .join("H3_photo-2026-12-14_00016_.png");
        assert!(image.is_file(), "missing {}", image.display());
        let _ = std::process::Command::new("explorer.exe")
            .arg(format!("/select,{}", image.display()))
            .spawn();
        std::thread::sleep(std::time::Duration::from_secs(3));
        let windows = super::selection::collection().expect("shell windows");
        let path = super::selection::selected_path(&windows);
        assert_eq!(path.as_deref(), image.to_str());
    }
}
