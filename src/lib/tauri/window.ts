import { invoke, isTauri } from "@tauri-apps/api/core";

export function setNativeControls(native: boolean) {
  if (isTauri()) {
    void invoke("set_native_controls", { native }).catch(console.error);
  }
}
