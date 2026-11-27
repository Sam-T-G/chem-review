// The haptics a module may ask the phone for. A module's contract.ts declares its own union, and the route
// passes onFeel across, so tsc fails at the route when a module asks for a kind the shell cannot play.
// Calls from the expo-haptics docs for SDK 58 (https://docs.expo.dev/versions/v58.0.0/sdk/haptics/).
import * as Haptics from 'expo-haptics'
import { Platform } from 'react-native'

export type Feel = 'land' | 'bond' | 'refuse' | 'done' | 'tick'

/** Plays one kind on the phone's motor: land a light tap, bond a medium one, refuse the warning pattern, done the
 *  success pattern, tick the short selection tap. The web build plays nothing, so a haptic is never the only
 *  feedback a student gets. */
export async function playFeel(kind: Feel): Promise<void> {
  if (Platform.OS === 'web') return
  try {
    if (kind === 'done') await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    else if (kind === 'refuse') await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
    else if (kind === 'tick') await Haptics.selectionAsync()
    else await Haptics.impactAsync(kind === 'bond' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light)
  } catch {
    // a phone with its motor switched off
  }
}
