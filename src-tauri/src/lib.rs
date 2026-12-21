use std::path::Path;
use tauri::{DragDropEvent, WindowEvent};
use tauri_plugin_fs::FsExt;

#[tauri::command]
fn path_is_file(path: String) -> bool {
    Path::new(&path).is_file()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![path_is_file])
        .on_window_event(|window, event| {
            if let WindowEvent::DragDrop(DragDropEvent::Drop { paths, .. }) = event {
                let scope = window.fs_scope();
                if let Some(path) = paths.first() {
                    if path.is_file() {
                        if let Some(parent) = path.parent() {
                            let _ = scope.allow_directory(parent, false);
                        }
                    }
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
