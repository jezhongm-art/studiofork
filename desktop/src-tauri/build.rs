fn main() {
    tauri_build::try_build(
        tauri_build::Attributes::new().app_manifest(
            tauri_build::AppManifest::new().commands(&[
                "native_audio_list_inputs",
                "native_audio_list_outputs",
                "native_audio_configure_playback_output",
                "native_audio_push_playback_pcm",
                "native_audio_pull_monitor_pcm",
                "native_audio_start_monitor",
                "native_audio_stop_monitor",
                "native_audio_get_input_levels",
                "native_audio_start_recording",
                "native_audio_stop_recording",
                "native_audio_abort_recording",
                "native_audio_diagnose",
            ]),
        ),
    )
    .expect("failed to run tauri-build");
}
