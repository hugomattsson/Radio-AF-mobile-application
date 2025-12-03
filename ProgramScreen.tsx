import React, { useRef, useEffect, useState } from "react";
import { View, Image, StyleSheet, Dimensions, Button, Animated, TextInput, Platform, Alert, ScrollView, Text, TouchableOpacity } from "react-native";
import { ParticleBackground } from "./ParticleBackground";
import { useNavigation } from "@react-navigation/native";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function ProgramScreen() {
  const navigation = useNavigation<any>();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [date, setDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [notificationText, setNotificationText] = useState("");
  const [repeatType, setRepeatType] = useState<"none" | "weekly">("none");


  // Ny state för alla schemalagda notiser (inklusive upprepande)
  const [scheduledMeta, setScheduledMeta] = useState<
    { id: string; text: string; date: Date; repeatType: string }[]
  >([]);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();

    registerForPushNotificationsAsync();
    loadScheduledNotifs();
  }, []);

  const loadScheduledNotifs = async () => {
    const stored = await AsyncStorage.getItem("scheduledNotifs");
    const arr = stored ? JSON.parse(stored) : [];
    // konvertera datum-strängar till Date-objekt
    const parsed = arr.map((n: any) => ({
      ...n,
      date: new Date(n.date),
    }));
    setScheduledMeta(parsed);
  };

  const registerForPushNotificationsAsync = async () => {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") {
      const { status: newStatus } = await Notifications.requestPermissionsAsync();
      if (newStatus !== "granted") {
        Alert.alert("Permission required", "Vi behöver tillåtelse att skicka notiser");
      }
    }
  };

const scheduleNotification = async () => {
  try {
    let trigger: any;

    if (repeatType === "none") {
      trigger = { type: 'date', date };
    } else if (repeatType === "weekly") {
      if (Platform.OS === "ios") {
        trigger = {
          type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
          repeats: true,
          weekday: date.getDay() === 0 ? 7 : date.getDay(),
          hour: date.getHours(),
          minute: date.getMinutes(),
          second: 0,
        };
      } else {
        // Android
        trigger = {
          repeats: true,
          seconds: 60 * 60 * 24 * 7, // var 7:e dag
        };
      }
    }

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Radio AF",
        body: notificationText || "Gå in och lyssna", 
      },
      trigger,
    });

    const newNotif = { id, text: notificationText || "RADIO AF", date, repeatType };

    setScheduledMeta((prev) => [...prev, newNotif]);

    const stored = await AsyncStorage.getItem("scheduledNotifs");
    const arr = stored ? JSON.parse(stored) : [];
    arr.push(newNotif);
    await AsyncStorage.setItem("scheduledNotifs", JSON.stringify(arr));

    Alert.alert("Notifikation schemalagd!", `Kommer: ${date.toLocaleString()}`);
  } catch (e) {
    console.error(e);
    Alert.alert("Fel", "Kunde inte schemalägga notis");
  }
};

  const deleteNotification = async (id: string) => {
    await Notifications.cancelScheduledNotificationAsync(id);
    const newArr = scheduledMeta.filter((n) => n.id !== id);
    setScheduledMeta(newArr);
    await AsyncStorage.setItem("scheduledNotifs", JSON.stringify(newArr));
  };

  return (
    <View style={styles.container}>
      <ParticleBackground count={65} inverted />

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Image
          source={require("./assets/textloggavit.png")}
          style={{
            width: SCREEN_WIDTH * 0.7,
            height: SCREEN_WIDTH * 0.15,
            resizeMode: "contain",
            marginTop: SCREEN_HEIGHT * 0.1,
            alignSelf: "center",
          }}
        />

        <Animated.View style={[styles.imageWrapper, { opacity: fadeAnim }]}>
          <Image source={require("./assets/program.png")} style={styles.image} />
        </Animated.View>

        <View style={styles.buttonContainer}>
          <Button title="Hem" onPress={() => navigation.goBack()} color="#fff" />
        </View>

        {/* --- Notis-sektion --- */}
        <View style={styles.notificationContainer}>
          <Button title="Välj tid & datum" onPress={() => setShowPicker(true)} />

          {showPicker && (
            <DateTimePicker
              value={date}
              mode="datetime"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={(event, selectedDate) => {
                if (event.type === "set" && selectedDate) setDate(selectedDate);
                if (Platform.OS !== "ios") setShowPicker(false);
              }}
              textColor="#fff"
              accentColor="#fff"
            />
          )}

          <TextInput
            placeholder="Skriv notis-text..."
            placeholderTextColor="#ccc"
            style={styles.textInput}
            value={notificationText}
            onChangeText={setNotificationText}
          />

          {/* Upprepning */}
          <View style={styles.repeatContainer}>
            <Text style={styles.repeatLabel}>Upprepning:</Text>

            <TouchableOpacity onPress={() => setRepeatType("none")}>
              <Text style={[styles.repeatOption, repeatType === "none" && styles.selected]}>Ingen</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setRepeatType("weekly")}>
              <Text style={[styles.repeatOption, repeatType === "weekly" && styles.selected]}>Varje vecka</Text>
            </TouchableOpacity>
          </View>

          <Button title="Schemalägg notis" onPress={scheduleNotification} />
        </View>

        {/* --- Lista över schemalagda notiser --- */}
        <Text style={styles.listHeader}>Schemalagda notiser</Text>
        {scheduledMeta.map((n) => (
          <View key={n.id} style={styles.listItem}>
            <Text style={styles.itemText}>{n.text}</Text>
            <Text style={styles.itemSub}>{n.date.toLocaleString()}</Text>
            <Text style={styles.itemSub}>{n.repeatType === "none" ? "Ingen upprepning" : "Varje vecka"}</Text>
            <Button title="Ta bort" onPress={() => deleteNotification(n.id)} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  scrollContainer: {
    paddingBottom: 50,
  },
  imageWrapper: {
    borderWidth: 3,
    borderColor: "#fff",
    borderRadius: 12,
    overflow: "hidden",
    marginVertical: 20,
    alignSelf: "center",
  },
  image: {
    width: SCREEN_WIDTH * 0.97,
    height: undefined,
    aspectRatio: 1,
    resizeMode: "contain",
  },
  buttonContainer: {
    marginVertical: 10,
    alignSelf: "center",
  },
  notificationContainer: {
    marginTop: 30,
    padding: 15,
    backgroundColor: "#111",
    borderRadius: 10,
    width: "90%",
    alignSelf: "center",
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#fff",
    color: "#fff",
    padding: 8,
    width: "100%",
    marginVertical: 10,
    borderRadius: 6,
  },
  repeatContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    flexWrap: "wrap",
    gap: 10,
  },
  repeatLabel: {
    color: "#fff",
    marginRight: 10,
  },
  repeatOption: {
    color: "#aaa",
    marginRight: 10,
  },
  selected: {
    color: "#0f0",
    fontWeight: "bold",
  },
  listHeader: {
    color: "#fff",
    fontSize: 18,
    marginTop: 20,
    alignSelf: "center",
  },
  listItem: {
    backgroundColor: "#222",
    padding: 10,
    margin: 10,
    borderRadius: 8,
  },
  itemText: { color: "#fff", fontWeight: "bold" },
  itemSub: { color: "#ccc", fontSize: 12, marginBottom: 5 },
});
