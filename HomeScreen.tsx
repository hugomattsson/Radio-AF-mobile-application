// HomeScreen.tsx
import React, { useEffect, useRef, useState } from "react";
import { PanResponder, Dimensions, Animated, View, TouchableOpacity, Text, Image, StyleSheet, Easing, Button } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Audio } from "expo-av";
import { useNavigation } from "@react-navigation/native";
import { ParticleBackground } from "./ParticleBackground";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");


export default function HomeScreen() {
  const navigation = useNavigation<any>();

  const [isPlaying, setIsPlaying] = useState(false);
  const [animationDone, setAnimationDone] = useState(false);

  const rotation = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(1)).current;
  const logoFade = useRef(new Animated.Value(1)).current;
  const buttonFade = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(0.8)).current;

  const topLogoOpacity = useRef(new Animated.Value(0)).current;
  const dragRotation = useRef(new Animated.Value(0)).current;
  const soundRef = useRef<Audio.Sound | null>(null);
  const lastRotation = useRef(0);

  const [nowPlaying, setNowPlaying] = useState<{title: string; artist: string} | null>(null);

  useEffect(() => {
    const id = dragRotation.addListener(({ value }) => {
      lastRotation.current = value;
    });
    return () => dragRotation.removeListener(id);
  }, [dragRotation]);

  const MAX_ROTATION_SPEED = 10;
  const rotationFactor = 0.5;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (e, gestureState) => {
        let deltaRotation = gestureState.dy * rotationFactor;
        deltaRotation = Math.max(-MAX_ROTATION_SPEED, Math.min(MAX_ROTATION_SPEED, deltaRotation));
        dragRotation.setValue(lastRotation.current + deltaRotation);
      },
      onPanResponderRelease: (e, gestureState) => {
        let velocity = gestureState.vy * 0.4;
        velocity = Math.max(-MAX_ROTATION_SPEED * 50, Math.min(MAX_ROTATION_SPEED * 50, velocity));

        Animated.decay(dragRotation, {
          velocity,
          deceleration: 0.997,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  useEffect(() => {
    Animated.timing(logoFade, { toValue: 1, duration: 800, useNativeDriver: true }).start(() => {
      const spinValue = new Animated.Value(0);

      Animated.timing(spinValue, { toValue: 1, duration: 1000, easing: Easing.out(Easing.exp), useNativeDriver: true }).start(() => {
        Animated.parallel([
          Animated.timing(logoFade, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.timing(logoScale, { toValue: 0.3, duration: 300, useNativeDriver: true }),
          Animated.timing(buttonFade, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(buttonScale, { toValue: 1, duration: 400, useNativeDriver: true }),
        ]).start(() => setAnimationDone(true));
      });

      Animated.loop(
        Animated.timing(rotation, { toValue: 1, duration: 2500, easing: Easing.linear, useNativeDriver: true })
      ).start();

      Animated.timing(logoFade, { toValue: 0, delay: 500, duration: 1500, useNativeDriver: true }).start();
    });
  }, []);

  const spin = rotation.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "720deg"] });

useEffect(() => {
  const loadSound = async () => {
    const { sound } = await Audio.Sound.createAsync(
      { uri: "https://stream.rcs.revma.com/e3tha8v4dkhvv" },
      { shouldPlay: false, isLooping: true}
    );
    soundRef.current = sound;
  };

  loadSound();

  return () => {
    // Lägg promise i IIFE
    if (soundRef.current) {
      (async () => {
        await soundRef.current!.unloadAsync();
      })();
    }
  };
}, []);


  useEffect(() => {
    async function enableAudio() {
      await Audio.setAudioModeAsync({
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
        allowsRecordingIOS: false,
      });
    }
    enableAudio();
  }, []);

  const togglePlay = async () => {
    if (!soundRef.current) return;
    if (!isPlaying) {
      await soundRef.current.playAsync();
      setIsPlaying(true);
    } else {
      await soundRef.current.pauseAsync();
      setIsPlaying(false);
    }
  };

  useEffect(() => {
    Animated.timing(topLogoOpacity, { toValue: 1, duration: 1000, delay: 2000, useNativeDriver: true }).start();
  }, []);

  useEffect(() => {
    const fetchNowPlaying = async () => {
      try {
        const response = await fetch(
          "https://revma.com/api/stations/e3tha8v4dkhvv/now_playing/?callback=jQuery123"
        );
        let text = await response.text();
        const jsonText = text.replace(/^jQuery\d+\((.*)\);$/, "$1");
        const data = JSON.parse(jsonText);
        setNowPlaying({ title: data.title, artist: data.artist });
      } catch (e) {
        console.log("Failed to fetch now playing:", e);
      }
    };
    fetchNowPlaying();
    const interval = setInterval(fetchNowPlaying, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.container}>
      <ParticleBackground count={65} />

      <Animated.Image
        source={require("./assets/textlogga.png")}
        style={{
          position: "absolute",
          top: SCREEN_HEIGHT * 0.1,
          width: SCREEN_WIDTH * 0.7,
          height: SCREEN_WIDTH * 0.15,
          resizeMode: "contain",
          opacity: topLogoOpacity,
        }}
      />

      <Animated.Image
        source={require("./assets/radiologga.png")}
        style={[
          styles.logo,
          { width: "38%", height: "38%", resizeMode: "contain", opacity: logoFade, transform: [{ rotate: spin }, { scale: logoScale }] },
        ]}
      />

      <View style={StyleSheet.absoluteFill} {...panResponder.panHandlers} />

      <Animated.View style={[styles.circleButton, { opacity: buttonFade, transform: [{ scale: buttonScale }], position: "absolute" }]}>
        <TouchableOpacity onPress={togglePlay} activeOpacity={0.8} disabled={!animationDone}>
          <Animated.View style={{ transform: [{ rotate: dragRotation.interpolate({ inputRange: [-300, 300], outputRange: ["-360deg", "360deg"] }) }] }}>
            <Ionicons name={isPlaying ? "pause-circle" : "play-circle"} size={60} color="#fff" />
          </Animated.View>
        </TouchableOpacity>
      </Animated.View>

        <Animated.View
        style={{
            position: "absolute",
            bottom: 50,
            opacity: buttonFade, // samma fade som radiologgan
        }}
        >
        
        {nowPlaying && (
          <Animated.View
            style={{
              position: "absolute",
              bottom: 90,
              left: 0,
              right: 0,
              alignItems: "center",
              opacity: buttonFade,
              paddingHorizontal: 20,
            }}
          >
            <View
              style={{
                backgroundColor: "rgba(200, 200, 200, 0.8)", // grå box med opacity
                borderRadius: 10,
                paddingVertical: 12,
                paddingHorizontal: 20,
                maxWidth: SCREEN_WIDTH * 0.9,
                alignItems: "center",
              }}
            >
              <Text
                style={{
                  color: "#000",
                  fontSize: 23,
                  fontWeight: "600",
                  textAlign: "center",
                  lineHeight: 29,
                  flexShrink: 1,
                  width: SCREEN_WIDTH * 0.8,
                }}
              >
                {nowPlaying.title}
              </Text>

              <Text
                style={{
                  color: "#444",
                  fontSize: 18,
                  marginTop: 6,
                  textAlign: "center",
                  fontStyle: "italic", // kursivt
                  lineHeight: 20,
                  flexShrink: 1,
                  width: SCREEN_WIDTH * 0.8,
                }}
              >
                {nowPlaying.artist}
              </Text>
            </View>
          </Animated.View>
        )}

        <Button
            title="Visa tablå"
            onPress={() => navigation.navigate("Program")}
            color="#000000ff"
        />
        </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", justifyContent: "center", alignItems: "center" },
  logo: { width: 200, height: 200, resizeMode: "contain" },
  circleButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
});
