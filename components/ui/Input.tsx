import React from "react";
import { Text, TextInput, TextInputProps, View } from "react-native";

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
}

export function Input({ label, error, className, ...rest }: InputProps & { className?: string }) {
  return (
    <View className="mb-3">
      {label ? <Text className="text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">{label}</Text> : null}
      <TextInput
        placeholderTextColor="#9CA3AF"
        className={`rounded-xl px-3 py-3 bg-white dark:bg-[#1E1E1E] text-gray-900 dark:text-gray-100 border ${
          error ? "border-danger" : "border-gray-300 dark:border-gray-700"
        } ${className ?? ""}`}
        {...rest}
      />
      {error ? <Text className="text-danger text-xs mt-1">{error}</Text> : null}
    </View>
  );
}
