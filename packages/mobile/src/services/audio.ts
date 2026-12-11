import { createAudioPlayer } from "expo-audio";
import { usePreferences } from "../stores/preferences";

let player: ReturnType<typeof createAudioPlayer> | undefined;
export async function playTurn() {
  if (!usePreferences.getState().sound) return;
  try {
    player ??= createAudioPlayer(require("../../assets/turn.wav"));
    player.volume = 0.4;
    await player.seekTo(0);
    player.play();
  } catch {
    /* Sound must not prevent a turn. */
  }
}
