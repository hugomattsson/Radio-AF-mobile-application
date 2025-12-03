import React, { useRef, useState, useEffect } from "react";
import { View, Dimensions } from "react-native";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
type ParticleProps = {
  count?: number;
  inverted?: boolean;
};

export const ParticleBackground = ({ count = 40, inverted = false }: ParticleProps) => {
  const particles = useRef(
    [...Array(count)].map(() => {
      const startX = Math.random() * SCREEN_WIDTH;
      const startY = Math.random() * SCREEN_HEIGHT;
      const size = 3 + Math.random() * 5;
      const phaseX = Math.random() * Math.PI * 2;
      const phaseY = Math.random() * Math.PI * 2;
      const speedX = 0.2 + Math.random() * 0.2;
      const speedY = 0.2 + Math.random() * 0.2;
      return {
        startX,
        startY,
        size,
        phaseX,
        phaseY,
        speedX,
        speedY,
        opacity: 0.3 + Math.random() * 0.5,
      };
    })
  ).current;

  const [time, setTime] = useState(0);

  useEffect(() => {
    let animationFrameId: number;
    const animate = () => {
      setTime(Date.now() / 1000);
      animationFrameId = requestAnimationFrame(animate);
    };
    animationFrameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  return (
    <View
      style={{
        position: "absolute",
        width: "100%",
        height: "100%",
        backgroundColor: inverted ? "#000" : "#fff",
      }}
    >
      {particles.map((p, i) => {
        const x = p.startX + Math.sin(time * p.speedX + p.phaseX) * 50;
        const y = p.startY + Math.sin(time * p.speedY + p.phaseY) * 50;
        return (
          <View
            key={i}
            style={{
              position: "absolute",
              width: p.size,
              height: p.size,
              borderRadius: p.size / 2,
              backgroundColor: inverted ? "#fff" : "#000",
              opacity: p.opacity,
              transform: [{ translateX: x }, { translateY: y }],
            }}
          />
        );
      })}
    </View>
  );
};
