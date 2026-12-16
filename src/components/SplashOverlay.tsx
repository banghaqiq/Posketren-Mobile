import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Polygon } from 'react-native-svg';
import splashSpec from '../../assets/splash.json';

interface SplashOverlayProps {
  visible: boolean;
  onFinish: () => void;
}

export const SplashOverlay: React.FC<SplashOverlayProps> = ({ visible, onFinish }) => {
  const [fadeOut] = useState(() => new Animated.Value(1));
  const [cubeOpacity] = useState(() => new Animated.Value(0));
  const [cubeScale] = useState(() => new Animated.Value(0.65));
  const [cubeY] = useState(() => new Animated.Value(-28));
  const [handOpacity] = useState(() => new Animated.Value(0));
  const [handX] = useState(() => new Animated.Value(-24));
  const [checkOpacity] = useState(() => new Animated.Value(0));
  const [checkScale] = useState(() => new Animated.Value(0.8));
  const [ringOpacity] = useState(() => new Animated.Value(0));
  const [ringScale] = useState(() => new Animated.Value(0.75));
  const [textOpacity] = useState(() => new Animated.Value(0));
  const [textY] = useState(() => new Animated.Value(16));

  useEffect(() => {
    if (!visible) return;

    const intro = Animated.parallel([
      Animated.sequence([
        Animated.delay(80),
        Animated.parallel([
          Animated.timing(cubeOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.spring(cubeScale, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }),
          Animated.timing(cubeY, {
            toValue: 0,
            duration: 420,
            easing: Easing.out(Easing.back(1.2)),
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(220),
        Animated.parallel([
          Animated.timing(handOpacity, { toValue: 1, duration: 320, useNativeDriver: true }),
          Animated.timing(handX, {
            toValue: 0,
            duration: 420,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(420),
        Animated.parallel([
          Animated.timing(checkOpacity, { toValue: 1, duration: 240, useNativeDriver: true }),
          Animated.spring(checkScale, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(600),
        Animated.parallel([
          Animated.timing(textOpacity, { toValue: 1, duration: 340, useNativeDriver: true }),
          Animated.timing(textY, {
            toValue: 0,
            duration: 380,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(680),
        Animated.parallel([
          Animated.sequence([
            Animated.timing(ringOpacity, { toValue: 0.25, duration: 260, useNativeDriver: true }),
            Animated.timing(ringOpacity, { toValue: 0, duration: 480, useNativeDriver: true }),
          ]),
          Animated.timing(ringScale, {
            toValue: 1.45,
            duration: 740,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]);

    intro.start();

    const finishTimer = setTimeout(() => {
      Animated.timing(fadeOut, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }).start(() => onFinish());
    }, 1550);

    return () => {
      clearTimeout(finishTimer);
      intro.stop();
    };
  }, [
    visible,
    onFinish,
    fadeOut,
    cubeOpacity,
    cubeScale,
    cubeY,
    handOpacity,
    handX,
    checkOpacity,
    checkScale,
    ringOpacity,
    ringScale,
    textOpacity,
    textY,
  ]);

  if (!visible) return null;

  const bgColor = (splashSpec as any)?.layers?.find((l: any) => l.sc)?.sc || '#FFFFFF';

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.overlay, { backgroundColor: bgColor, opacity: fadeOut }]}
    >
      <View style={styles.stage}>
        <Animated.View
          style={[
            styles.ringWrap,
            { opacity: ringOpacity, transform: [{ scale: ringScale }] },
          ]}
        >
          <Svg width={220} height={220} viewBox="-180 -180 360 360">
            <Circle cx={0} cy={0} r={170} stroke="#2563EB" strokeWidth={4} fill="none" />
          </Svg>
        </Animated.View>

        <Animated.View
          style={[
            styles.layerCenter,
            {
              opacity: handOpacity,
              transform: [{ translateX: handX }],
            },
          ]}
        >
          <Svg width={200} height={200} viewBox="-200 -180 400 380">
            <Path
              d="M -155 -10 C -170 55 -170 110 -125 135 C -80 160 -40 160 5 165 C 50 170 117 117 135 105 C 153 93 140 66 125 78 C 100 98 70 102 25 112 C -20 102 -40 85 -75 75 C -110 65 -127 35 -142 -10 Z"
              fill="#1E3A8A"
              stroke="#FFFFFF"
              strokeWidth={6}
              strokeLinejoin="round"
            />
          </Svg>
        </Animated.View>

        <Animated.View
          style={[
            styles.layerCenter,
            {
              opacity: cubeOpacity,
              transform: [{ translateY: cubeY }, { scale: cubeScale }],
            },
          ]}
        >
          <Svg width={160} height={160} viewBox="-130 -135 260 275">
            <G>
              <Polygon
                points="0,-118 108,-58 0,2 -108,-58"
                fill="#FBBF24"
                stroke="#EA580C"
                strokeWidth={10}
                strokeLinejoin="round"
              />
              <Polygon
                points="-108,-58 0,2 0,122 -108,62"
                fill="#F59E0B"
                stroke="#EA580C"
                strokeWidth={10}
                strokeLinejoin="round"
              />
              <Polygon
                points="0,2 108,-58 108,62 0,122"
                fill="#F59E0B"
                stroke="#EA580C"
                strokeWidth={10}
                strokeLinejoin="round"
              />
              <Polygon
                points="-38,-96 -14,-109 94,-49 94,-12 70,1 70,-36"
                fill="#EA580C"
              />
              <Path
                d="M -98 -53 L 0 2 L 98 -53 M 0 2 L 0 112"
                stroke="#FFFFFF"
                strokeWidth={5}
                strokeLinecap="round"
                fill="none"
              />
            </G>
          </Svg>
        </Animated.View>

        <Animated.View
          style={[
            styles.layerCenter,
            {
              opacity: checkOpacity,
              transform: [{ scale: checkScale }],
            },
          ]}
        >
          <Svg width={180} height={180} viewBox="-120 -120 320 260">
            <Path
              d="M 18 32 Q 38 64 58 82 Q 112 10 168 -52"
              stroke="#FFFFFF"
              strokeWidth={32}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Path
              d="M 18 32 Q 38 64 58 82 Q 112 10 168 -52"
              stroke="#2563EB"
              strokeWidth={18}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </Svg>
        </Animated.View>
      </View>

      <Animated.View
        style={[
          styles.wordmarkWrap,
          { opacity: textOpacity, transform: [{ translateY: textY }] },
        ]}
      >
        <Text style={styles.wordmark}>Paket In</Text>
        <Text style={styles.wordmarkSub}>Pondok Pesantren Nurul Jadid</Text>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  layerCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmarkWrap: {
    marginTop: 12,
    alignItems: 'center',
    gap: 4,
  },
  wordmark: {
    fontSize: 30,
    fontWeight: '900',
    color: '#1E3A8A',
    letterSpacing: 0.5,
  },
  wordmarkSub: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
});
