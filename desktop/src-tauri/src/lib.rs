mod audio_engine;

use audio_engine::{
    sanitize_preferred_buffer_size, AbortRecordingResponse, AudioDiagnosticsResponse,
    AudioEngineHandle, ChannelMode, ConfigurePlaybackOutputParams, ConfigurePlaybackOutputResponse,
    InputLevelsResponse, ListInputsResponse, ListOutputsResponse, MonitorInfoResponse,
    RecordingStartResponse, RecordingStopResponse, StartMonitorParams, StartRecordingParams,
    StopMonitorResponse,
};
use tauri::{Manager, State};

#[tauri::command]
fn native_audio_list_inputs(
    engine: State<'_, AudioEngineHandle>,
) -> Result<ListInputsResponse, String> {
    engine.list_inputs()
}

#[tauri::command]
fn native_audio_list_outputs(
    engine: State<'_, AudioEngineHandle>,
) -> Result<ListOutputsResponse, String> {
    engine.list_outputs()
}

#[tauri::command]
fn native_audio_configure_playback_output(
    engine: State<'_, AudioEngineHandle>,
    output_device_id: Option<String>,
    playback_sample_rate: Option<u32>,
    preferred_buffer_size: Option<u32>,
    enabled: Option<bool>,
) -> Result<ConfigurePlaybackOutputResponse, String> {
    engine.configure_playback_output(ConfigurePlaybackOutputParams {
        output_device_id,
        playback_sample_rate,
        preferred_buffer_size,
        enabled,
    })
}

#[tauri::command]
fn native_audio_push_playback_pcm(
    engine: State<'_, AudioEngineHandle>,
    request: tauri::ipc::Request<'_>,
) -> Result<(), String> {
    match request.body() {
        tauri::ipc::InvokeBody::Raw(bytes) => {
            engine.push_playback_pcm_bytes(bytes);
            Ok(())
        }
        tauri::ipc::InvokeBody::Json(value) => {
            if let Some(b64) = value.get("pcmBase64").and_then(|v| v.as_str()) {
                use base64::Engine;
                let decoded = base64::engine::general_purpose::STANDARD
                    .decode(b64)
                    .map_err(|e| format!("Invalid pcmBase64 payload: {e}"))?;
                engine.push_playback_pcm_bytes(&decoded);
                return Ok(());
            }
            Err("Expected raw binary interleaved f32 PCM payload".to_string())
        }
    }
}

#[tauri::command]
fn native_audio_pull_monitor_pcm(
    engine: State<'_, AudioEngineHandle>,
    max_frames: Option<usize>,
    encoding: Option<String>,
) -> tauri::ipc::Response {
    let limit = max_frames.unwrap_or(2048);
    let bytes = engine.pull_fx_monitor_pcm_bytes(limit);
    if encoding.as_deref() == Some("base64") {
        use base64::Engine;
        let b64 = base64::engine::general_purpose::STANDARD.encode(&bytes);
        let json = serde_json::json!({ "pcmBase64": b64 }).to_string();
        return tauri::ipc::Response::new(json);
    }
    tauri::ipc::Response::new(bytes)
}

#[tauri::command]
fn native_audio_start_monitor(
    engine: State<'_, AudioEngineHandle>,
    input_device_id: Option<String>,
    channel_mode: Option<String>,
    output_enabled: Option<bool>,
    fx_monitor_tap: Option<bool>,
    monitor_output_gain: Option<f64>,
    scope: Option<String>,
    input_gain_db: Option<f64>,
    preferred_buffer_size: Option<u32>,
) -> Result<MonitorInfoResponse, String> {
    let fx_tap_flag = fx_monitor_tap.unwrap_or(false);
    let output_flag = if fx_tap_flag {
        false
    } else {
        output_enabled.unwrap_or(true)
    };
    let resolved_scope = scope.unwrap_or_else(|| {
        if output_flag || fx_tap_flag {
            "track".to_string()
        } else {
            "test".to_string()
        }
    });
    engine.start_monitor(StartMonitorParams {
        input_device_id: input_device_id.unwrap_or_default().trim().to_string(),
        channel_mode: ChannelMode::parse(channel_mode.as_deref()),
        output_enabled: output_flag,
        fx_monitor_tap,
        monitor_output_gain,
        scope: resolved_scope,
        input_gain_db,
        preferred_buffer_size: sanitize_preferred_buffer_size(preferred_buffer_size),
    })
}

#[tauri::command]
fn native_audio_stop_monitor(
    engine: State<'_, AudioEngineHandle>,
    scope: Option<String>,
) -> Result<StopMonitorResponse, String> {
    engine.stop_monitor(scope)
}

#[tauri::command]
fn native_audio_get_input_levels(engine: State<'_, AudioEngineHandle>) -> InputLevelsResponse {
    engine.get_input_levels()
}

#[tauri::command]
fn native_audio_start_recording(
    engine: State<'_, AudioEngineHandle>,
    input_device_id: Option<String>,
    channel_mode: Option<String>,
    input_gain_db: Option<f64>,
    preferred_buffer_size: Option<u32>,
) -> Result<RecordingStartResponse, String> {
    engine.start_recording(StartRecordingParams {
        input_device_id: input_device_id.unwrap_or_default().trim().to_string(),
        channel_mode: ChannelMode::parse(channel_mode.as_deref()),
        input_gain_db,
        preferred_buffer_size: sanitize_preferred_buffer_size(preferred_buffer_size),
    })
}

#[tauri::command]
fn native_audio_stop_recording(
    engine: State<'_, AudioEngineHandle>,
) -> Result<RecordingStopResponse, String> {
    engine.stop_recording()
}

#[tauri::command]
fn native_audio_abort_recording(
    engine: State<'_, AudioEngineHandle>,
) -> Result<AbortRecordingResponse, String> {
    engine.abort_recording()
}

#[tauri::command]
fn native_audio_diagnose(
    engine: State<'_, AudioEngineHandle>,
) -> Result<AudioDiagnosticsResponse, String> {
    engine.diagnose()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let audio_engine = AudioEngineHandle::new();

    let app = tauri::Builder::default()
        .manage(audio_engine)
        .on_window_event(|window, event| {
            if matches!(event, tauri::WindowEvent::Destroyed) {
                window.state::<AudioEngineHandle>().shutdown();
            }
        })
        .invoke_handler(tauri::generate_handler![
            native_audio_list_inputs,
            native_audio_list_outputs,
            native_audio_configure_playback_output,
            native_audio_push_playback_pcm,
            native_audio_pull_monitor_pcm,
            native_audio_start_monitor,
            native_audio_stop_monitor,
            native_audio_get_input_levels,
            native_audio_start_recording,
            native_audio_stop_recording,
            native_audio_abort_recording,
            native_audio_diagnose,
        ])
        .build(tauri::generate_context!())
        .expect("error while building StudioFork desktop application");

    app.run(|app_handle, event| {
        if matches!(event, tauri::RunEvent::Exit) {
            app_handle.state::<AudioEngineHandle>().shutdown();
        }
    });
}
