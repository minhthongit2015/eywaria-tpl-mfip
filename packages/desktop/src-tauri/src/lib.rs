//! The desktop shell. Everything is in the library half so `main.rs` stays the launch rule and
//! mobile targets could reuse the rest.

mod handoff;
mod launch;
mod node_cli;
mod node_program;
mod runtime_child;

pub use launch::{resolve_launch, Face, Launch};
pub use node_cli::run_node_cli;

use runtime_child::RuntimeChild;
use serde::Serialize;
use std::sync::Mutex;
use tauri::{Manager, RunEvent};

/// The runtime child of this window, once started. Held here, so it ends with the app.
#[derive(Default)]
struct RuntimeHolder(Mutex<Option<RuntimeChild>>);

/// What the webview needs to reach the runtime: its control endpoint and the token it presents.
#[derive(Serialize)]
struct RuntimeConnection {
    url: String,
    token: String,
}

/// The window's runtime - started as this shell's child on the first call, and again when the
/// one before has exited - with the address and token the webview connects with. Off the main
/// thread: starting it waits for the child's handoff.
#[tauri::command]
async fn runtime_connection(app: tauri::AppHandle) -> Result<RuntimeConnection, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let holder = app.state::<RuntimeHolder>();
        let mut slot = holder.0.lock().map_err(|error| error.to_string())?;
        if !slot.as_mut().is_some_and(RuntimeChild::is_running) {
            *slot = Some(RuntimeChild::start()?);
        }
        let endpoint = &slot.as_ref().expect("started above").endpoint;
        Ok(RuntimeConnection {
            url: endpoint.control_url.clone(),
            token: endpoint.token.clone(),
        })
    })
    .await
    .map_err(|error| error.to_string())?
}

/// Opens the window. The webview asks for its runtime through `runtime_connection`; when the app
/// exits, the child is stopped (`RuntimeChild`'s drop).
pub fn run() {
    tauri::Builder::default()
        .manage(RuntimeHolder::default())
        .invoke_handler(tauri::generate_handler![runtime_connection])
        .build(tauri::generate_context!())
        .expect("error while building the application")
        .run(|app, event| {
            if let RunEvent::Exit = event {
                if let Ok(mut slot) = app.state::<RuntimeHolder>().0.lock() {
                    slot.take();
                }
            }
        });
}
