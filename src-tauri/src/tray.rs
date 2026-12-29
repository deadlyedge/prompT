use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{
    AppHandle, Manager, Runtime,
    menu::{MenuBuilder, MenuItemBuilder},
    tray::{MouseButton, TrayIconBuilder, TrayIconEvent},
};
use tauri_plugin_global_shortcut::{Code, Modifiers, Shortcut, ShortcutState};

use crate::MAIN_WINDOW;

pub(crate) const TRAY_ID: &str = "main";
const TRAY_TOOLTIP: &str = "promp-t";
const MENU_SHOW_HIDE: &str = "show-hide";
const MENU_QUIT: &str = "quit";

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum WindowAction {
    Show,
    Hide,
}

// Tray and tray menu interactions take focus away from the window, so the
// toggle only looks at visibility: a visible, not minimized window hides;
// anything else comes to the front.
pub(crate) fn tray_window_action(visible: bool, minimized: bool) -> WindowAction {
    if visible && !minimized {
        WindowAction::Hide
    } else {
        WindowAction::Show
    }
}

pub(crate) fn apply_window_action<R: Runtime>(app: &AppHandle<R>, action: WindowAction) {
    let Some(window) = app.get_webview_window(MAIN_WINDOW) else {
        return;
    };
    match action {
        WindowAction::Hide => {
            let _ = window.hide();
        }
        WindowAction::Show => {
            let _ = window.unminimize();
            let _ = window.show();
            let _ = window.set_focus();
        }
    }
}

pub(crate) fn toggle_main_window<R: Runtime>(app: &AppHandle<R>) {
    let Some(window) = app.get_webview_window(MAIN_WINDOW) else {
        return;
    };
    let visible = window.is_visible().unwrap_or(false);
    let minimized = window.is_minimized().unwrap_or(false);
    apply_window_action(app, tray_window_action(visible, minimized));
}

// Win+Ctrl+Numpad . mirrors the Arke "Open with" shortcut habit.
pub(crate) fn toggle_shortcut() -> Shortcut {
    Shortcut::new(
        Some(Modifiers::CONTROL | Modifiers::SUPER),
        Code::NumpadDecimal,
    )
}

pub(crate) fn is_toggle_shortcut(shortcut: &Shortcut, state: ShortcutState) -> bool {
    state == ShortcutState::Pressed
        && shortcut.matches(Modifiers::CONTROL | Modifiers::SUPER, Code::NumpadDecimal)
}

// The global shortcut keeps the focus rule: a visible focused window hides,
// anything else (behind other windows, minimized, or hidden) comes to the front.
pub(crate) fn shortcut_window_action(visible: bool, focused: bool) -> WindowAction {
    if visible && focused {
        WindowAction::Hide
    } else {
        WindowAction::Show
    }
}

pub(crate) fn toggle_main_window_from_shortcut<R: Runtime>(app: &AppHandle<R>) {
    let Some(window) = app.get_webview_window(MAIN_WINDOW) else {
        return;
    };
    let visible = window.is_visible().unwrap_or(false);
    let focused = window.is_focused().unwrap_or(false);
    apply_window_action(app, shortcut_window_action(visible, focused));
}

// Windows emits Click(Down), Click(Up), DoubleClick, and a final Click(Up) for
// a double click, so single clicks are ignored there to avoid toggling three
// times. Other platforms have no DoubleClick event and toggle on a single
// click release.
#[cfg(windows)]
fn is_toggle_event(event: &TrayIconEvent) -> bool {
    matches!(
        event,
        TrayIconEvent::DoubleClick {
            button: MouseButton::Left,
            ..
        }
    )
}

#[cfg(not(windows))]
fn is_toggle_event(event: &TrayIconEvent) -> bool {
    matches!(
        event,
        TrayIconEvent::Click {
            button: MouseButton::Left,
            button_state: tauri::tray::MouseButtonState::Up,
            ..
        }
    )
}

// Returns Ok(()) without a tray when the app has no default icon; the command
// then reports that the tray is unavailable.
fn create_tray<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    let Some(icon) = app.default_window_icon().cloned() else {
        return Ok(());
    };
    let show_hide = MenuItemBuilder::with_id(MENU_SHOW_HIDE, "Show / Hide").build(app)?;
    let quit = MenuItemBuilder::with_id(MENU_QUIT, "Quit").build(app)?;
    let menu = MenuBuilder::new(app).items(&[&show_hide, &quit]).build()?;
    TrayIconBuilder::with_id(TRAY_ID)
        .icon(icon)
        .tooltip(TRAY_TOOLTIP)
        .menu(&menu)
        // Double click toggles the window on Windows (single click elsewhere);
        // the menu stays on right click.
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            MENU_SHOW_HIDE => toggle_main_window(app),
            MENU_QUIT => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if is_toggle_event(&event) {
                toggle_main_window(tray.app_handle());
            }
        })
        .build(app)?;
    Ok(())
}

// The tray icon is created on first use and only toggled visible afterwards,
// so launches that never enable it show no tray icon at all.
pub(crate) fn set_tray_visible<R: Runtime>(
    app: &AppHandle<R>,
    visible: bool,
) -> Result<(), String> {
    if app.tray_by_id(TRAY_ID).is_none() {
        if !visible {
            return Ok(());
        }
        create_tray(app).map_err(|error| error.to_string())?;
    }
    let tray = app
        .tray_by_id(TRAY_ID)
        .ok_or_else(|| "System tray icon is not available".to_string())?;
    tray.set_visible(visible).map_err(|error| error.to_string())
}

#[derive(Default)]
pub(crate) struct TrayState(AtomicBool);

impl TrayState {
    pub(crate) fn enabled(&self) -> bool {
        self.0.load(Ordering::Relaxed)
    }

    pub(crate) fn set_enabled(&self, enabled: bool) {
        self.0.store(enabled, Ordering::Relaxed);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hides_only_a_visible_non_minimized_window() {
        assert_eq!(tray_window_action(true, false), WindowAction::Hide);
        assert_eq!(tray_window_action(true, true), WindowAction::Show);
        assert_eq!(tray_window_action(false, false), WindowAction::Show);
        assert_eq!(tray_window_action(false, true), WindowAction::Show);
    }

    #[test]
    fn shortcut_hides_only_a_visible_focused_window() {
        assert_eq!(shortcut_window_action(true, true), WindowAction::Hide);
        assert_eq!(shortcut_window_action(true, false), WindowAction::Show);
        assert_eq!(shortcut_window_action(false, false), WindowAction::Show);
        assert_eq!(shortcut_window_action(false, true), WindowAction::Show);
    }

    #[test]
    fn recognizes_only_the_pressed_toggle_shortcut() {
        let shortcut = toggle_shortcut();
        assert!(is_toggle_shortcut(&shortcut, ShortcutState::Pressed));
        assert!(!is_toggle_shortcut(&shortcut, ShortcutState::Released));
        let other = Shortcut::new(Some(Modifiers::CONTROL), Code::KeyN);
        assert!(!is_toggle_shortcut(&other, ShortcutState::Pressed));
    }
}
