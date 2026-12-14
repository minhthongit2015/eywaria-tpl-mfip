//! The line the runtime child hands its address and token over on - app-platform's `owned-process`
//! protocol (`libraries/app-platform/src/owned-process/`), read here in Rust: one stdout line,
//! `OWNED_PROCESS_HANDOFF_PREFIX` followed by a JSON object. Other stdout lines are not the handoff.

use serde::{Deserialize, Serialize};

/// `OWNED_PROCESS_HANDOFF_PREFIX` of app-platform's `owned-process`.
pub const HANDOFF_PREFIX: &str = "eywaria-handoff ";

/// What the child hands over (`EywariaTplMfipEndpoint` in the runtime package).
#[derive(Debug, Clone, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RuntimeEndpoint {
    pub control_url: String,
    pub web_url: String,
    pub token: String,
}

/// The endpoint a stdout line hands over, or `None` for any other line.
pub fn parse_handoff(line: &str) -> Option<RuntimeEndpoint> {
    serde_json::from_str(line.trim_end().strip_prefix(HANDOFF_PREFIX)?).ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_line_the_runtime_writes() {
        let line = r#"eywaria-handoff {"controlUrl":"ws://127.0.0.1:50123/control","webUrl":"http://127.0.0.1:50123/","token":"t"}"#;
        assert_eq!(
            parse_handoff(line),
            Some(RuntimeEndpoint {
                control_url: "ws://127.0.0.1:50123/control".into(),
                web_url: "http://127.0.0.1:50123/".into(),
                token: "t".into(),
            })
        );
    }

    #[test]
    fn ignores_every_other_line() {
        assert_eq!(parse_handoff("listening on http://127.0.0.1:1/"), None);
        assert_eq!(parse_handoff("eywaria-handoff not json"), None);
    }
}
