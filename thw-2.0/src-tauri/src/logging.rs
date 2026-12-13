pub fn init() {
    let _ = env_logger::builder()
        .filter_level(log::LevelFilter::Info)
        .try_init();
    log::info!("TheHighWRLD 2.0 backend starting (v{})", env!("CARGO_PKG_VERSION"));
}
