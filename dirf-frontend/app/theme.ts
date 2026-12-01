import { createTheme, rem } from "@mantine/core";

export const theme = createTheme({
  primaryColor: "brand",
  colors: {
    brand: [
      "#f1f0ff",
      "#e5e3ff",
      "#cbc8ff",
      "#aea9ff",
      "#948bff",
      "#8074fa",
      "#7063ed",
      "#5f52d9",
      "#5146c5",
      "#463db0",
    ],
    success: [
      "#eaf7f0",
      "#d4f0e0",
      "#b0e2c7",
      "#86d2ab",
      "#5fc392",
      "#43b880",
      "#35b477",
      "#299e65",
      "#208c58",
      "#14794a",
    ],
  },
  fontFamily: "Arial, system-ui, sans-serif",
  headings: {
    fontFamily: "Georgia, serif",
    fontWeight: "600",
  },
  defaultRadius: "lg",
  spacing: {
    xs: rem(8),
    sm: rem(12),
    md: rem(16),
    lg: rem(24),
    xl: rem(32),
  },
  components: {
    Button: {
      defaultProps: {
        radius: "md",
      },
    },
    Paper: {
      defaultProps: {
        radius: "lg",
        withBorder: true,
        shadow: "xs",
      },
    },
    TextInput: {
      defaultProps: {
        radius: "md",
      },
    },
    PasswordInput: {
      defaultProps: {
        radius: "md",
      },
    },
    Select: {
      defaultProps: {
        radius: "md",
      },
    },
    Switch: {
      defaultProps: {
        withThumbIndicator: false,
      },
    },
  },
});
