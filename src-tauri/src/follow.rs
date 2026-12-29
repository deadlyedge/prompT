use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use tauri::{AppHandle, Emitter, Runtime};

use crate::{allow_parent_directory, lock};

const POLL_INTERVAL: Duration = Duration::from_millis(500);
const RETRY_MIN_BACKOFF: Duration = Duration::from_secs(1);
const RETRY_MAX_BACKOFF: Duration = Duration::from_secs(30);

// Emitted with the selection event name as payload when a manager channel
// cannot be opened, so the frontend can revert the setting and tell the user.
pub const FOLLOW_ERROR_EVENT: &str = "follow-error";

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

    // Turns the watch on or off. The error covers starting the poll thread; an
    // unavailable manager channel is reported through FOLLOW_ERROR_EVENT while
    // the thread keeps retrying with a backoff.
    pub fn set_enabled<R: Runtime>(
        self: &Arc<Self>,
        app: &AppHandle<R>,
        enabled: bool,
        open: fn() -> Option<Poller>,
    ) -> Result<(), String> {
        self.enabled.store(enabled, Ordering::Release);
        if !enabled {
            // Forget the last selection so turning the follow back on re-emits it.
            *lock(&self.last_path) = None;
            return Ok(());
        }
        if self.started.swap(true, Ordering::AcqRel) {
            return Ok(());
        }
        let watch = Arc::clone(self);
        let app = app.clone();
        let spawned = std::thread::Builder::new()
            .name(self.thread_name.to_owned())
            .spawn(move || watch.run(app, open));
        if spawned.is_err() {
            self.started.store(false, Ordering::Release);
            return Err(String::from("Failed to start the file manager watcher"));
        }
        Ok(())
    }

    fn run<R: Runtime>(self: Arc<Self>, app: AppHandle<R>, open: fn() -> Option<Poller>) {
        let mut poll = self.open_poller(&app, open);
        loop {
            std::thread::sleep(POLL_INTERVAL);
            if !self.enabled.load(Ordering::Acquire) {
                continue;
            }
            let selected = poll();
            self.handle_selection(&app, selected);
        }
    }

    // Opens the manager channel, retrying with a backoff while the watch stays
    // on. The thread keeps waiting while the setting is off, so a later enable
    // retries instead of leaving the watch permanently dead.
    fn open_poller<R: Runtime>(&self, app: &AppHandle<R>, open: fn() -> Option<Poller>) -> Poller {
        let mut backoff = RETRY_MIN_BACKOFF;
        loop {
            if !self.enabled.load(Ordering::Acquire) {
                backoff = RETRY_MIN_BACKOFF;
                std::thread::sleep(POLL_INTERVAL);
                continue;
            }
            if let Some(poll) = open() {
                return poll;
            }
            let _ = app.emit(FOLLOW_ERROR_EVENT, self.event);
            std::thread::sleep(backoff);
            backoff = (backoff * 2).min(RETRY_MAX_BACKOFF);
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
