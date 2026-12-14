//! The runtime as a child this shell owns - never detached, never written down.
//!
//! The window starts the Node program as `start --view parent --port 0`: it runs the app's runtime,
//! listens on a free loopback port, and hands its address and token over on stdout. The shell keeps
//! the `Child`; when the window closes it closes the child's stdin, which the child stops on, and
//! kills it if it has not exited after `STOP_GRACE`. If this shell dies instead, the operating
//! system closes that pipe for it, so the child stops all the same: nothing outlives the window.

use crate::handoff::{parse_handoff, RuntimeEndpoint};
use crate::node_program::locate_node_program;
use std::io::{BufRead, BufReader};
use std::process::{Child, Command, Stdio};
use std::sync::mpsc;
use std::time::{Duration, Instant};

/// How long the child has to hand off: a cold start of Node and the runtime takes about a second.
const HANDOFF_TIMEOUT: Duration = Duration::from_secs(20);
/// How long a child that was asked to stop has before it is killed.
const STOP_GRACE: Duration = Duration::from_secs(5);
/// How often the bounded wait for its exit looks again - std has no timed wait on a child.
const EXIT_CHECK: Duration = Duration::from_millis(50);

/// A running runtime child and what it handed over.
pub struct RuntimeChild {
    child: Child,
    pub endpoint: RuntimeEndpoint,
}

impl RuntimeChild {
    /// Starts the child and waits for its handoff.
    pub fn start() -> Result<RuntimeChild, String> {
        let program = locate_node_program()?;
        let mut command = Command::new(&program.node);
        command
            .arg(&program.script)
            .args(["start", "--view", "parent", "--port", "0"])
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::inherit());
        hide_console(&mut command);
        let mut child = command
            .spawn()
            .map_err(|error| format!("could not start the runtime: {error}"))?;
        let stdout = child.stdout.take().ok_or("the runtime has no stdout")?;

        // Read on a thread of its own, which keeps draining stdout after the handoff so a child
        // that goes on printing never blocks on a full pipe.
        let (sender, receiver) = mpsc::channel();
        std::thread::spawn(move || {
            let mut sender = Some(sender);
            for line in BufReader::new(stdout).lines().map_while(Result::ok) {
                if let Some(endpoint) = parse_handoff(&line) {
                    if let Some(sender) = sender.take() {
                        let _ = sender.send(endpoint);
                    }
                }
            }
        });
        match receiver.recv_timeout(HANDOFF_TIMEOUT) {
            Ok(endpoint) => Ok(RuntimeChild { child, endpoint }),
            Err(_) => {
                let _ = child.kill();
                let status = child.wait().ok().and_then(|status| status.code());
                Err(match status {
                    Some(code) => format!("the runtime exited ({code}) before it was ready"),
                    None => "the runtime did not get ready in time".to_string(),
                })
            }
        }
    }

    /// Whether the child is still running - a crashed one is started again on the next connect.
    pub fn is_running(&mut self) -> bool {
        matches!(self.child.try_wait(), Ok(None))
    }
}

impl Drop for RuntimeChild {
    fn drop(&mut self) {
        // Closing its stdin is what the child stops on.
        drop(self.child.stdin.take());
        let deadline = Instant::now() + STOP_GRACE;
        while Instant::now() < deadline {
            if !matches!(self.child.try_wait(), Ok(None)) {
                return;
            }
            std::thread::sleep(EXIT_CHECK);
        }
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

/// A GUI program on Windows that starts a console program opens a console window for it.
#[cfg(windows)]
fn hide_console(command: &mut Command) {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    command.creation_flags(CREATE_NO_WINDOW);
}

#[cfg(not(windows))]
fn hide_console(_command: &mut Command) {}
