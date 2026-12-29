use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use tauri::{AppHandle, Emitter, Runtime};

use crate::{allow_parent_directory, lock};

const POLL_INTERVAL: Duration = Duration::from_millis(500);

// Reads the manager's current selection; it is set up and used on the polling
// thread because channels that need message pumps or COM apartments belong to it.
pub type Poller = Box<dyn FnMut() -> Option<String>>;

// Polls one file manager for its selected file while its follow setting is on
// and tells the frontend which file is selected there.
pub struct SelectionWatch {
    event: &'static str,
    thread_name: &'static str,
    enabled: AtomicBool,
    started: AtomicBool,
    last_path: Mutex<Option<String>>,
}

impl SelectionWatch {
    pub const fn new(event: &'static str, thread_name: &'static str) -> Self {
        Self {
            event,
            thread_name,
            enabled: AtomicBool::new(false),
            started: AtomicBool::new(false),
            last_path: Mutex::new(None),
        }
    }

    pub fn set_enabled<R: Runtime>(
        self: &Arc<Self>,
        app: &AppHandle<R>,
        enabled: bool,
        open: fn() -> Option<Poller>,
    ) {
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
            .name(self.thread_name.to_owned())
            .spawn(move || watch.run(app, open));
    }

    fn run<R: Runtime>(self: Arc<Self>, app: AppHandle<R>, open: fn() -> Option<Poller>) {
        // A manager without its channel stays silent; the setting keeps its value.
        let Some(mut poll) = open() else {
            return;
        };
        loop {
            std::thread::sleep(POLL_INTERVAL);
            if !self.enabled.load(Ordering::Relaxed) {
                continue;
            }
            let selected = poll();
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
            let _ = app.emit(self.event, path);
        }
    }
}
