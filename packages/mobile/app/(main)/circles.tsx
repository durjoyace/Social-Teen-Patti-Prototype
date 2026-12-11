import { useState, useEffect } from "react";
import {
  ScrollView,
  Text,
  TextInput,
  Pressable,
  Alert,
  StyleSheet,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { api } from "../../src/services/api";
import { gameSocket } from "../../src/services/socket";
import { colors } from "../../src/theme/tokens";

type Circle = {
  id: string;
  name: string;
  night: { day: number; time: string; zone: string } | null;
  code: string | null;
};
const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export default function Circles() {
  const [key, setKey] = useState("");
  const [circles, setCircles] = useState<Circle[]>([]);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function refresh(join = false) {
    setBusy(true);
    try {
      if (join) {
        await api.post("/circles", { action: "join", key: key.trim() });
        setKey("");
      }
      setCircles((await api.get<{ circles: Circle[] }>("/circles")).circles);
    } catch (e) {
      Alert.alert(
        "Game nights",
        e instanceof Error ? e.message : "Try again later.",
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  async function sit(code: string) {
    setBusy(true);
    try {
      const result = await gameSocket.joinByCode(code);
      if (!result.success)
        throw Error(result.error || "Ask the host for a new table.");
      router.replace("/(main)/lobby");
    } catch (e) {
      Alert.alert(
        "Could not join",
        e instanceof Error ? e.message : "Try again later.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 22, paddingTop: 64, gap: 16 }}
    >
      <Text style={s.title}>Game nights</Text>
      <Text style={s.body}>
        Join a circle with your host’s key. Turn on reminders in Settings for a
        heads-up 30 minutes before each game.
      </Text>
      <TextInput
        style={[s.card, s.body]}
        value={key}
        autoCorrect={false}
        autoCapitalize="characters"
        onChangeText={setKey}
        placeholder="Circle key"
        placeholderTextColor={colors.white50}
      />
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Pressable disabled={busy || !key.trim()} onPress={() => refresh(true)}>
          <Text style={[s.action, !key.trim() && { opacity: 0.5 }]}>
            Join circle
          </Text>
        </Pressable>
        <Pressable disabled={busy} onPress={() => refresh()}>
          <Text style={s.action}>{busy ? "Checking…" : "Refresh tables"}</Text>
        </Pressable>
      </View>
      {circles.map(({ id, name, night, code }) => (
        <View key={id} style={s.card}>
          <Text style={s.title}>{name}</Text>
          <Text style={s.body}>
            {night
              ? days[night.day] + " · " + night.time + " " + night.zone
              : "No weekly time set"}
          </Text>
          {code ? (
            <Pressable disabled={busy} onPress={() => sit(code)}>
              <Text style={s.action}>Join open table</Text>
            </Pressable>
          ) : (
            <Text style={s.body}>Waiting for the host to open a table.</Text>
          )}
        </View>
      ))}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  card: {
    padding: 18,
    borderRadius: 18,
    backgroundColor: colors.surface,
    gap: 8,
  },
  title: { fontSize: 24, fontWeight: "700", color: colors.white },
  body: { color: colors.white80, fontSize: 16, lineHeight: 23 },
  action: {
    paddingVertical: 14,
    fontWeight: "700",
    color: colors.gold,
    fontSize: 16,
  },
});
