// src/components/AnimatedNumber.jsx
import React, { useEffect, useRef } from 'react';
import { Animated, Text } from 'react-native';

export default function AnimatedNumber({ value, style, prefix = '' }) {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const displayValue  = useRef(0);

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue:         value,
      duration:        800,
      useNativeDriver: false,
    }).start();
  }, [value]);

  animatedValue.addListener(({ value: v }) => {
    displayValue.current = v;
  });

  const formatCLP = (amount) => {
    return new Intl.NumberFormat('es-CL', {
      style:                 'currency',
      currency:              'CLP',
      minimumFractionDigits: 0,
    }).format(Math.round(amount));
  };

  return (
    <Animated.Text style={style}>
      <AnimatedText animatedValue={animatedValue} formatFn={formatCLP} />
    </Animated.Text>
  );
}

const AnimatedText = ({ animatedValue, formatFn }) => {
  const [display, setDisplay] = React.useState('$0');

  useEffect(() => {
    const id = animatedValue.addListener(({ value }) => {
      setDisplay(formatFn(value));
    });
    return () => animatedValue.removeListener(id);
  }, []);

  return <Text>{display}</Text>;
};