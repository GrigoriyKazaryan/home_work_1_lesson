import React from "react";
import { Pressable, Text, ActivityIndicator, PressableProps } from "react-native";

type Variant = "primary" | "secondary" | "danger" | "ghost";

interface ButtonProps extends Omit<PressableProps, "children"> {
  label: string;
  variant?: Variant;
  loading?: boolean;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: "bg-accent-light dark:bg-accent-dark",
  secondary: "bg-card-light dark:bg-card-dark border border-gray-300 dark:border-gray-700",
  danger: "bg-danger",
  ghost: "bg-transparent",
};

const VARIANT_TEXT_CLASSES: Record<Variant, string> = {
  primary: "text-white",
  secondary: "text-gray-900 dark:text-gray-100",
  danger: "text-white",
  ghost: "text-accent-light dark:text-accent-dark",
};

export function Button({
  label,
  variant = "primary",
  loading = false,
  fullWidth = false,
  disabled,
  className,
  ...rest
}: ButtonProps & { className?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      className={`rounded-xl px-4 py-3 items-center justify-center active:opacity-70 ${
        VARIANT_CLASSES[variant]
      } ${fullWidth ? "w-full" : ""} ${disabled ? "opacity-50" : ""} ${className ?? ""}`}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={variant === "secondary" || variant === "ghost" ? "#1565C0" : "#fff"} />
      ) : (
        <Text className={`font-semibold text-base ${VARIANT_TEXT_CLASSES[variant]}`}>{label}</Text>
      )}
    </Pressable>
  );
}
