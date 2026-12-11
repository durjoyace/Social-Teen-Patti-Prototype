import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { api } from "./api";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function changeReminders(enable: boolean) {
  if (!enable) return api.delete("/reminders");
  if (Platform.OS === "android")
    await Notifications.setNotificationChannelAsync("game-nights", {
      name: "Game nights",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  if (!(await Notifications.requestPermissionsAsync()).granted)
    throw Error("Allow notifications in device settings to receive reminders.");
  const { data: token } = await Notifications.getExpoPushTokenAsync({
    projectId: Constants.expoConfig?.extra?.eas?.projectId,
  });
  return api.post("/reminders", { token });
}
